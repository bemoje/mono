import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithoutConfig } from './internal/commandsWithoutConfig'

/**
 * An add-on of a command that does not need the config: it and those below it run also with one that is not valid, on
 * the defaults of the app.
 */
export function worksWithoutConfig<C extends ICommand>(cmd: C): C {
  commandsWithoutConfig.add(cmd)
  return cmd
}
