import type { CompletionShell } from '../../types/CompletionShell'
import { BASH_COMPLETION } from './BASH_COMPLETION'
import { POWERSHELL_COMPLETION } from './POWERSHELL_COMPLETION'
import type { CompletionSetup } from './CompletionSetup'

/** How each shell completes an app. */
export const COMPLETION_SETUPS: Readonly<Record<CompletionShell, CompletionSetup>> = {
  powershell: POWERSHELL_COMPLETION,
  bash: BASH_COMPLETION,
}
