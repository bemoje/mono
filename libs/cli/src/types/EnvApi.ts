import type { ICommand } from './ICommand'
import type { Option } from './Option'
import type { env } from '../env'

/** What the `env` plugin offers to other code: the environment variable of each option. */
export type EnvApi = {
  /**
   * Gives the name of the variable that sets the `option` on the command `cmd`. It is undefined for an option that has
   * no variable.
   */
  variableOf: (option: Option, cmd: ICommand) => string | undefined
}
