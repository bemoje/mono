import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'

/** A command that the config may set defaults of, and its options that it may, also those it inherits. */
export type ConfigurableCommand = { cmd: ICommand; options: readonly Option[] }
