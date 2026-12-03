/** Prints for one task of a run: each line with `[<task name>]:` in front. */
export type TaskLog = {
  readonly log: (message: string) => void
  readonly error: (message: string) => void
  /** A line that a child process wrote, to the stream it wrote it to. */
  readonly line: (line: string, stream: 'stdout' | 'stderr') => void
}
