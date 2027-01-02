/** What the profile of a shell knows an app by. */
export type CompletionApp = {
  /** the name of the program, then its aliases */
  names: readonly string[]
  /** the name the command completion had before */
  formerName?: string
}
