import type { Option } from '@bemoje/cli/Option'

/** The option as the help says it: one whose default the config replaced is without the words for that of the app. */
export function optionAsShown(
  /** as the help says it so far */
  shown: Option,
  /** the option of the command, whose default may be one that was replaced */
  option: Option,
  replacedDefaults: ReadonlyMap<Option, unknown>
): Option {
  return replacedDefaults.has(option) ? { ...shown, defaultValueDescription: undefined } : shown
}
