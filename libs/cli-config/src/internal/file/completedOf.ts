import type { ConfigState } from './ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'

/** What is there once the commands of the CLI are complete. Throws before. */
export function completedOf(cli: ICommand, { completed }: ConfigState): NonNullable<ConfigState['completed']> {
  if (!completed) {
    throw new Error(
      `The config file of \`${cli.name}\` is there once the app is ready, with all its commands and options.`
    )
  }
  return completed
}
