import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/** The command line with `open` in front, unless it starts with a command of the CLI or an option. */
export function putOpenInFront(cli: ICommand, argv: readonly string[]): string[] {
  const [first = ''] = argv
  const isSearch = !first.startsWith('-') && !findCommand(cli, first)
  return isSearch ? ['open', ...argv] : [...argv]
}
