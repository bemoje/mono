/** What a lint run did, as paths from the root. */
export interface LintRun {
  /** The files it linted. */
  linted: readonly string[]
  /** The files linted that came out with no message. */
  clean: readonly string[]
  /** The files whose content its fixes changed. */
  fixed: readonly string[]
}
