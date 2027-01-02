import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'

/** A command with the options that the config can set on it. The options that the command inherits are among them. */
export type CommandWithDefaults = { cmd: ICommand; options: readonly Option[] }
