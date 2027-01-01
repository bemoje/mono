import type { OptionChanges } from './OptionChanges'

/** What a command changes of an option it has, for itself and for the commands below it. */
export type OptionOverride = {
  /** the name of the option */
  name: string
  changes: OptionChanges
}
