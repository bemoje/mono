import type { Option } from './Option'

/**
 * What a command may change about an option that it has: how the help shows it, its default, and whether it can be
 * configured. A property that is left out stays as it is. How the option is parsed cannot change.
 */
export type OptionChanges<Value = Option['defaultValue']> = Pick<
  Option,
  'description' | 'group' | 'defaultValueDescription' | 'hideFromHelp'
> & {
  /**
   * Whether the option can only be typed on this command and on the commands below it: it has no environment variable,
   * and no place in the config file or in a preset.
   *
   * `false` takes back what a command above changed. When the option was declared with `true`, `false` gives it a place
   * in the config file again, but no environment variable.
   */
  hideFromConfig?: boolean
  /** The new default value. The description of the old default is dropped with it. */
  defaultValue?: Value
}
