import { BASH_WRAPPER } from './bashWrapper'
import { POWERSHELL_WRAPPER } from './powershellWrapper'
import type { Shell } from './Shell'

type ShellSetup = {
  /** the function that stands in front of bfind */
  wrapper: string
  /** what the profile of the shell has, to define it */
  profileLine: string
  /** loads the profile in a shell that is open */
  reload: string
  /** the word that loads another file, as a profile that is not the default one */
  source: string
}

/** How each shell gets its wrapper. */
export const SHELL_SETUPS: Readonly<Record<Shell, Readonly<ShellSetup>>> = {
  powershell: {
    wrapper: POWERSHELL_WRAPPER,
    profileLine:
      'if (Get-Command bfind -ErrorAction SilentlyContinue) { bfind shell powershell | Out-String | Invoke-Expression }',
    reload: '. $PROFILE',
    source: '.',
  },
  bash: {
    wrapper: BASH_WRAPPER,
    profileLine: 'command -v bfind >/dev/null && eval "$(bfind shell bash)"',
    reload: 'source ~/.bashrc',
    source: 'source',
  },
}
