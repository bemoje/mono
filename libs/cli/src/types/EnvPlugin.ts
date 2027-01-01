import type { ICommand } from './ICommand'
import type { Option } from './Option'

/** What the plugin of the environment puts on the root. */
export type EnvPlugin = {
  /** the name of the variable of an option that the command has. Undefined for one that takes none */
  variableOf: (option: Option, cmd: ICommand) => string | undefined
}
