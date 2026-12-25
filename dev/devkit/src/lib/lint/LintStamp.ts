/** What the lint result of a file depends on, and a hash of it. */
export interface LintStamp {
  /** A hash of the paths and the content of the dependencies. */
  stamp: string
  /** Every file whose content can alter the lint result of the file, itself included, sorted. */
  dependencies: readonly string[]
}
