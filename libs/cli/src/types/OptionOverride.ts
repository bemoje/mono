import type { OptionChanges } from './OptionChanges'

/** What a command changes of an option it has, for itself and for the commands below it. */
export type OptionOverride = {
  /** the camel-cased long name of the option, not its flag */
  name: string
  changes: OptionChanges
}
