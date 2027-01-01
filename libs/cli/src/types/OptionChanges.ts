import type { Option } from './Option'

/**
 * What a command may change of an option it has: how it is shown and what it has by default, nothing of how it is
 * read. What is left out stays as it is.
 */
export type OptionChanges<Value = Option['defaultValue']> = Pick<
  Option,
  'description' | 'group' | 'defaultValueDescription' | 'hideFromHelp'
> & {
  /**
   * the option has no config and no environment variable here and below. `false` brings back what a command above hides,
   * but not where the command that declared the option hides it: then there is nothing to bring back
   */
  hideFromConfig?: boolean
  defaultValue?: Value
}
