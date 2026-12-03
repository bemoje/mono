/** The options of `runProgram`. */
export interface RunProgramOptions {
  /** The folder it runs in. Default: the current working directory. */
  cwd?: string
  /** Variables added to the environment of this process. One set to undefined is left out. */
  env?: Record<string, string | undefined>
  /**
   * - `pipe` (the default): what it writes is captured, and each line is told to `onLine` as it comes. It reads
   *   nothing, unless `input` is given.
   * - `inherit`: it reads and writes the terminal of this process, and Ctrl+C is left to it: this process does not end
   *   before it does.
   * - `ignore`: it reads nothing, and what it writes is dropped.
   */
  stdio?: 'pipe' | 'inherit' | 'ignore'
  /** What it reads, as if typed, followed by the end of the input. */
  input?: string
  /** Told each line that it writes, without its line break, as it comes. With `stdio: 'pipe'` only. */
  onLine?: (line: string, stream: 'stdout' | 'stderr') => void
  /**
   * When aborted, the program is ended, and every process it started with it. One that is aborted already is not
   * started: it resolves as canceled, with exit code 1.
   */
  signal?: AbortSignal
  /** Ends it, as `signal` does, when it has run this long. */
  timeoutMs?: number
  /**
   * How long a program that is ended gets to end on its own before it is forced, where the system can ask a program
   * to end. Default: 3000.
   */
  graceMs?: number
  /**
   * It runs on its own: it is not ended when this process ends, and with `stdio: 'ignore'` this process can end before
   * it does. `signal` and `timeoutMs` still end it.
   */
  detached?: boolean
  /** A program that fails (an exit code that is not 0, canceled or timed out) throws a `ProgramError`. */
  throwOnFailure?: boolean
}
