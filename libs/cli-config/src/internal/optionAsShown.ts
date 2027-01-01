import type { Option } from '@bemoje/cli/Option'

/** The option as the help says it: one whose default the config replaced is without the words for that of the app. */
export function optionAsShown(option: Option, replacedDefaults: ReadonlyMap<Option, unknown>): Option {
  return replacedDefaults.has(option) ? { ...option, defaultValueDescription: undefined } : option
}
