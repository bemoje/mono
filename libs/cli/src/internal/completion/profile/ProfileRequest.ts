import type { CompletionApp } from './CompletionApp'
import type { CompletionShell } from '../../../types/CompletionShell'
import type { ConsoleLike } from '../../../types/ConsoleLike'

/** What an install or an uninstall is asked to do. */
export type ProfileRequest = {
  app: CompletionApp
  shell: CompletionShell
  /** the profile, when it is not the default one of the shell */
  profile?: string
  /** do it without asking */
  yes?: boolean
  logger: ConsoleLike
}
