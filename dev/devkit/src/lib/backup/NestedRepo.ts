/** A git repo of its own inside mono, which mono ignores and a push of mono backs up. */
export type NestedRepo = {
  /** What the reader calls it. */
  name: string
  /** From the repo root. */
  directory: string
  /** The message of its commits. */
  message: string
  /** Makes its files ready to be added. */
  prepare?: () => Promise<unknown>
}
