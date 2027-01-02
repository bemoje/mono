import type { ICommand } from './ICommand'
import type { Option } from './Option'
import type { Options } from './Options'
import type { PluginBuilder } from './PluginBuilder'

/**
 * A place to look up the value of an option that the user did not type, such as the environment or a config file. A
 * plugin adds one with its `PluginBuilder`.
 */
export type ValueSource = {
  /** What errors and the help call the source, such as `'environment'`. */
  name: string
  /**
   * Gives the value of the `option` on the command `cmd`, or undefined when the source has none. What it throws is
   * reported as an error of the command line.
   *
   * The value is normalized and checked after this, in the same way as a typed value.
   */
  valueFor: (option: Option, cmd: ICommand) => Options[string]
  /**
   * Whether the value of a list that adds to its default replaces that default, and what later sources have. Without
   * this, the values are put together. For every other option, the value always replaces the default.
   */
  replacesDefault?: boolean
  /** Whether the help shows only the name of the source and not the value, which may be a secret. */
  hidesValue?: boolean
}
