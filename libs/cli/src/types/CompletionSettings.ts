import type { CompletionShell } from './CompletionShell'

/** What an app says of its own to the plugin of Tab completion */
export type CompletionSettings = {
  /** what more the script of a shell holds, before what completes the app: the line in the profile loads both */
  addedScript?: (shell: CompletionShell) => string
  /** the summary of the command completion, for a script that does more than complete */
  summary?: string
  /** the description of the command completion, a line each */
  description?: readonly string[]
  /**
   * the name the command completion had before: it stays, hidden, with what printed and installed the script, as a
   * profile may still run it
   */
  formerName?: string
}
