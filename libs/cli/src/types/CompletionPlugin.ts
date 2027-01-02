import type { CompletionCandidate } from './CompletionCandidate'
import type { CompletionShell } from './CompletionShell'

/** What the plugin of Tab completion puts on a command */
export type CompletionPlugin = {
  /**
   * what may be typed at the cursor: `words` are those after the name of the app, the last of them the one at the
   * cursor, `''` where none is typed yet
   */
  candidates: (words: readonly string[]) => CompletionCandidate[]
  /** the script that the line in the profile loads: what the app adds, and what has the shell complete it */
  script: (shell: CompletionShell) => string
}
