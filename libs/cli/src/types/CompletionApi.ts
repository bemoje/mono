import type { CompletionCandidate } from './CompletionCandidate'
import type { CompletionShell } from './CompletionShell'
import type { CompletionSettings } from './CompletionSettings'
import type { completion } from '../completion'

/** What the `completion` plugin offers to other code: the candidates at the cursor, and the script of each shell. */
export type CompletionApi = {
  /**
   * Lists what may be typed at the cursor.
   *
   * `argv` holds what was typed after the name of the app. Its last item is the one at the cursor, which is `''` when
   * nothing of it is typed yet.
   */
  candidates: (argv: readonly string[]) => CompletionCandidate[]
  /**
   * Gives the script that completes the app in the `shell`, which the line in the profile loads. It starts with the
   * script that the app adds with its {@link CompletionSettings}.
   */
  script: (shell: CompletionShell) => string
}
