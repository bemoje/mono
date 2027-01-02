import type { ConfigState } from './ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'

/**
 * Gives the part of the state that needs every command and option of the app.
 *
 * @throws When the app is not ready yet.
 */
export function readyStateOf(cli: ICommand, { ready }: ConfigState): NonNullable<ConfigState['ready']> {
  if (!ready) {
    throw new Error(
      `The config file of \`${cli.name}\` is there once the app is ready, with all its commands and options.`
    )
  }
  return ready
}
