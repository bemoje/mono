import quoteAsPowerShellSingleQuotedLiteral from './quoteAsPowerShellSingleQuotedLiteral'

const STRICT_MODE_AND_UTF8_OUTPUT = [
  `$ErrorActionPreference = 'Stop'`,
  `$PSNativeCommandUseErrorActionPreference = $true`,
  `$ProgressPreference = 'SilentlyContinue'`,
  `[Console]::OutputEncoding = $OutputEncoding = [System.Text.UTF8Encoding]::new($false)`,
].join('\n')

/**
 * PowerShell code for `-EncodedCommand` (UTF-16LE in base64, which no command line quoting touches): strict, with
 * output in UTF-8, and run as a script block that gets the arguments as `$args`, each as a literal.
 */
export default function encodePowerShellCodeWithArgumentsAndStrictMode(
  code: string,
  args: readonly string[]
): string {
  const script = `${STRICT_MODE_AND_UTF8_OUTPUT}\n& {\n${code}\n} ${args.map(quoteAsPowerShellSingleQuotedLiteral).join(' ')}`
  return Buffer.from(script, 'utf16le').toString('base64')
}
