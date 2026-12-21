import colors from 'ansi-colors'
import readline from 'node:readline'

type Chunk = string | Uint8Array

/**
 * Runs a step with its `[STARTED]` line shown while it runs, on a terminal only: the line is left open, at the start
 * of a line (what comes before it ends its lines), so that what follows replaces it. A step that wrote nothing through
 * this process leaves the cursor on that line, which is erased for the caller's own line to take its place. A step
 * that wrote through it gets a line break before its first output, so that `[STARTED]` stays a line of its own, and
 * nothing it wrote is erased. A step that throws erases nothing either, and the error starts on a line of its own.
 * Without a terminal it only runs the step: a log is plain text.
 *
 * What a child process writes to the terminal it shares is not seen: its first line follows `[STARTED]` on the same
 * line.
 */
export async function withStartLine(line: string, run: () => Promise<unknown>): Promise<void> {
  if (process.stdout.isTTY !== true) {
    await run()
    return
  }
  process.stdout.write(`${colors.dim(line)} ${colors.yellow.dim('[STARTED]')}`)
  const watch = watchOutput()
  let isFailed = true
  try {
    await run()
    isFailed = false
  } finally {
    watch.stop()
    if (isFailed) {
      watch.endLine()
    }
  }
  if (watch.hasWritten) {
    watch.endLine()
  } else {
    eraseLine()
  }
}

function eraseLine() {
  readline.cursorTo(process.stdout, 0)
  readline.clearLine(process.stdout, 0)
}

/** Watches what this process writes to stdout and stderr, and puts a line break before the first of it. */
function watchOutput() {
  const { stdout, stderr } = process
  const originalWrites = { stdout: stdout.write, stderr: stderr.write }
  let isLineOpen = true
  const watch = {
    hasWritten: false,
    endLine() {
      if (isLineOpen) {
        originalWrites.stdout.call(stdout, '\n')
        isLineOpen = false
      }
    },
    stop() {
      stdout.write = originalWrites.stdout
      stderr.write = originalWrites.stderr
    },
  }
  const watched = (original: typeof stdout.write) => {
    return function (this: unknown, chunk: Chunk, ...rest: unknown[]) {
      if (chunk.length) {
        if (!watch.hasWritten) {
          watch.hasWritten = true
          watch.endLine()
        }
        isLineOpen = !endsWithLineBreak(chunk)
      }
      return (original as (...args: unknown[]) => boolean).call(this, chunk, ...rest)
    } as typeof stdout.write
  }
  stdout.write = watched(originalWrites.stdout)
  stderr.write = watched(originalWrites.stderr)
  return watch
}

function endsWithLineBreak(chunk: Chunk): boolean {
  return typeof chunk === 'string' ? chunk.endsWith('\n') : chunk.at(-1) === 10
}
