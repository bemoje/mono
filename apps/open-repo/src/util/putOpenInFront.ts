import type { Command } from '@bemoje/cli/Command'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the command line has
type AnyCommand = Command<any, any, any, any>

/**
 * The command line with the search named in front, when it asks for the help or the version of one: the help is then
 * that of the search. With only options, as --help alone, it stays with the CLI.
 */
export function putOpenInFront(cli: AnyCommand, argv: readonly string[]): string[] {
  // Nothing runs: the command is only read. Any other search is that of the
  // default command already
  const { cmd } = cli.parseArgv([...argv])
  const hasOnlyOptions = argv.every((word) => {
    return word.startsWith('-')
  })
  return cmd === cli && !hasOnlyOptions ? ['open', ...argv] : [...argv]
}
