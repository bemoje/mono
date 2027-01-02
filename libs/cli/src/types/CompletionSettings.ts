import type { CompletionShell } from './CompletionShell'
import type { completion } from '../completion'

/** The settings of the `completion` plugin. All of them may be left out. */
export type CompletionSettings = {
  /**
   * Gives code for the `shell` to load along with the completion, such as a function that changes the directory. It
   * comes before the code that completes the app.
   */
  addedScript?: (shell: CompletionShell) => string
  /** The summary of the command `completion`. Set it when `addedScript` makes the script do more than complete. */
  summary?: string
  /** The description of the command `completion`, one item for each line. */
  description?: readonly string[]
  /**
   * The name that the command `completion` had in an earlier version of the app.
   *
   * A hidden command keeps that name. It still prints and installs the script, because the profile of a user may still
   * run it.
   */
  formerName?: string
}
