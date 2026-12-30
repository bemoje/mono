import type { PackageManager } from './PackageManager'

export type CommandLine = { program: string; args: string[] }

/** The command line that runs a script, also one that is named like a command of the package manager. */
export function createCommandLine(
  packageManager: PackageManager,
  script: string,
  scriptArgs: readonly string[]
): CommandLine {
  const program = packageManager === 'yarn-classic' ? 'yarn' : packageManager
  const separator = isSeparatorNeeded(packageManager, scriptArgs) ? ['--'] : []
  return { program, args: ['run', script, ...separator, ...scriptArgs] }
}

// Without a separator of ours, npm takes a flag after the script name as its
// own, and yarn classic takes all up to the first one among the arguments. The
// others pass every word on, so ours would reach the script.
function isSeparatorNeeded(packageManager: PackageManager, scriptArgs: readonly string[]): boolean {
  return packageManager === 'npm'
    ? scriptArgs.length > 0
    : packageManager === 'yarn-classic' && scriptArgs.includes('--')
}
