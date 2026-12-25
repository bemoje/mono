/** Prints for one workspace of a run that handles several at once: each line with the workspace's name in front. */
export interface WorkspaceLog {
  log(message: string): void
  error(message: string): void
  /** A line that a child process wrote, to the stream it wrote it to. */
  line(line: string, stream: 'stdout' | 'stderr'): void
}
