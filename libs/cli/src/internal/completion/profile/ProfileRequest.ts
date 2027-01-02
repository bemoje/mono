import type { CompletionApp } from './CompletionApp'
import type { CompletionShell } from '../../../types/CompletionShell'
import type { ConsoleLike } from '../../../types/ConsoleLike'

/** What the user asks an install or an uninstall to do. */
export type ProfileRequest = {
  app: CompletionApp
  shell: CompletionShell
  /** The path of the profile. When it is left out, the default profile of the shell is changed. */
  profile?: string
  /** Whether to change the profile without asking. */
  yes?: boolean
  logger: ConsoleLike
}
