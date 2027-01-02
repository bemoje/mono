import type { ConfigState } from './ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'

/** What is there once the commands of the CLI are complete. Throws before. */
export function readyStateOf(cli: ICommand, { ready }: ConfigState): NonNullable<ConfigState['ready']> {
  if (!ready) {
    throw new Error(
      `The config file of \`${cli.name}\` is there once the app is ready, with all its commands and options.`
    )
  }
  return ready
}
