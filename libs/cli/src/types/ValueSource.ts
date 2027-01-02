import type { ICommand } from './ICommand'
import type { Option } from './Option'
import type { Options } from './Options'

/** Where the value of an option comes from when it is not typed, as the environment or a config. */
export type ValueSource = {
  /** one word: errors and the help say it */
  name: string
  /** the value of the option on the command. Undefined when it has none. What it throws is what is wrong with it */
  valueFor: (option: Option, cmd: ICommand) => Options[string]
  /** of a list that adds to its default: its answer takes the place of what is below it, in place of adding to it */
  replacesDefault?: boolean
  /** the help names the source in place of the value */
  hidesValue?: boolean
}
