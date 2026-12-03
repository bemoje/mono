import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import encodePowerShellCodeWithArgumentsAndStrictMode from './encodePowerShellCodeWithArgumentsAndStrictMode'
import findProgramAsExecaWouldStartIt from './findProgramAsExecaWouldStartIt'
import findWhichStandardStreamsAreInherited from './findWhichStandardStreamsAreInherited'

/**
 * The execa call that runs PowerShell 7 code, or a .ps1 file as it is (`-File`: setting strict mode or UTF-8 output
 * first would change what the file sees). No profile, plain text on stderr (`-OutputFormat Text`, not CLIXML), and
 * `-NonInteractive` unless the child reads the terminal.
 *
 * @throws {Error} If pwsh is not on the PATH. Windows PowerShell 5 is not taken for it.
 */
export default function callPowerShell<OptionsType extends Options | SyncOptions>(
  script: { code: string } | { file: string },
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const pwsh = findProgramAsExecaWouldStartIt('pwsh', options)
  if (!pwsh) {
    throw new Error('PowerShell 7 (pwsh) is not on the PATH: install it, https://aka.ms/install-powershell.')
  }
  const flags = [
    '-NoProfile',
    ...(findWhichStandardStreamsAreInherited(options).input ? [] : ['-NonInteractive']),
    '-OutputFormat',
    'Text',
  ]
  const scriptArguments =
    'code' in script
      ? ['-EncodedCommand', encodePowerShellCodeWithArgumentsAndStrictMode(script.code, args)]
      : ['-File', script.file, ...args]
  return { file: pwsh, fileArguments: [...flags, ...scriptArguments], options }
}
