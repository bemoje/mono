import crossSpawn from 'cross-spawn'

/** What `runChild` resolves with. */
export interface ChildResult {
  /** The exit code of the child: 1 when a signal ended it. */
  exitCode: number
  /** What it wrote to stdout. Empty when it inherits the output. */
  stdout: string
  /** What it wrote to stderr. Empty when it inherits the output. */
  stderr: string
  /** What it wrote to both, in the order it came. Empty when it inherits the output. */
  output: string
}

/** The options of `runChild`. */
export interface RunChildOptions {
  cwd?: string
  env?: NodeJS.ProcessEnv
  /**
   * `pipe` (the default) captures what the child writes, and tells each line to `onLine` as it comes. `inherit` leaves
   * it to the terminal, and Ctrl+C to the child: this process does not end before the child does.
   */
  stdio?: 'pipe' | 'inherit'
  /** Told each line that the child writes, without its line break, as it comes. */
  onLine?: (line: string, stream: 'stdout' | 'stderr') => void
}

/**
 * Starts a child process and resolves when it has ended, with its exit code and what it wrote. It does not wait in
 * this process, so other work goes on while it runs. Each argument reaches the child as it is, also on Windows, where
 * a command such as npm is a .cmd file that only a shell can start (cross-spawn quotes each argument for that shell).
 *
 * @throws {Error} If the child cannot be started at all (rejects).
 */
export function runChild(command: string, args: string[], options: RunChildOptions = {}): Promise<ChildResult> {
  const { cwd, env, stdio = 'pipe', onLine } = options
  const captured = { stdout: '', stderr: '', output: '' }
  // A Ctrl+C reaches the child as well: the child decides when it ends (vitest in watch mode), not this process
  const leaveSigintToChild = () => {}
  if (stdio === 'inherit') {
    process.on('SIGINT', leaveSigintToChild)
  }

  return new Promise<ChildResult>((resolve, reject) => {
    const child = crossSpawn.spawn(command, args, {
      cwd,
      env,
      stdio: stdio === 'inherit' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    })
    for (const name of ['stdout', 'stderr'] as const) {
      const stream = child[name]
      if (!stream) {
        continue
      }
      let partial = ''
      stream.setEncoding('utf8')
      stream.on('data', (chunk: string) => {
        captured[name] += chunk
        captured.output += chunk
        const lines = (partial + chunk).split(/\r?\n/)
        partial = lines.pop()!
        for (const line of lines) {
          onLine?.(line, name)
        }
      })
      stream.on('end', () => {
        if (partial) {
          onLine?.(partial, name)
        }
      })
    }
    child.on('error', reject)
    child.on('close', (code: number | null) => resolve({ exitCode: code ?? 1, ...captured }))
  }).finally(() => process.off('SIGINT', leaveSigintToChild))
}
