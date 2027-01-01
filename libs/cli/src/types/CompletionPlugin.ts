import type { CompletionCandidate } from './CompletionCandidate'
import type { CompletionShell } from './CompletionShell'

/** What the plugin of Tab completion puts on a command */
export type CompletionPlugin = {
  /**
   * what may be typed at the cursor: `words` are those after the name of the app, the last of them the one at the
   * cursor, `''` where none is typed yet
   */
  candidates: (words: readonly string[]) => CompletionCandidate[]
  /** the script that has the shell complete the app, for one that prints it with a script of its own */
  script: (shell: CompletionShell) => string
}
