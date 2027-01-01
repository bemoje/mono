import type { Command } from '@bemoje/cli/Command'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command line has
type AnyCommand = Command<any, any, any, any>

/**
 * The command line with `'open'` in front, when it is for that command: it names no command of the CLI. With only
 * options, one that does something of its own, as --help, stays with the CLI.
 */
export function putOpenInFront(cli: AnyCommand, argv: readonly string[]): string[] {
  return isForOpen(cli, argv) ? ['open', ...argv] : [...argv]
}

function isForOpen(cli: AnyCommand, argv: readonly string[]): boolean {
  // Nothing runs: the command and the option action are only read
  const { cmd, optionAction } = cli.parseArgv([...argv])
  const hasOnlyOptions = argv.every((word) => {
    return word.startsWith('-')
  })
  return cmd === cli && !(optionAction && hasOnlyOptions)
}
