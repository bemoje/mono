/** The names that a line in a profile may call an app by. */
export type CompletionApp = {
  /** The name of the program, and then its aliases. */
  names: readonly string[]
  /** The name that the command for completion had in an earlier version of the app. */
  formerName?: string
}
