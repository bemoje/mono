/** How a program ended, and what it wrote. */
export interface ProgramResult {
  /** Its exit code: 1 when it did not end on its own (ended by a signal, or canceled before it started). */
  exitCode: number
  /** What it wrote to stdout. Empty unless `stdio` is `pipe`. */
  stdout: string
  /** What it wrote to stderr. Empty unless `stdio` is `pipe`. */
  stderr: string
  /** What it wrote to both. In the order it came, except from `runProgramSync`: stdout, then stderr. */
  output: string
  /** Whether it was ended because `signal` was aborted. */
  canceled: boolean
  /** Whether it was ended because it ran for `timeoutMs`. */
  timedOut: boolean
  /** The name of the signal that ended it, when one did. */
  endedBySignal: string | undefined
}
