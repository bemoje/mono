import type { OptionChanges } from './OptionChanges'

/** One change that a command makes to an option it has. It applies to the commands below it too. */
export type OptionOverride = {
  /** The name of the option in camel case: `'dryRun'` for `--dry-run`. */
  name: string
  changes: OptionChanges
}
