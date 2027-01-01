import type { Option } from './Option'

/**
 * What a command may change of an option it has: how it is shown and what it has by default, nothing of how it is
 * read. What is left out stays as it is.
 */
export type OptionChanges<Value = Option['defaultValue']> = Pick<
  Option,
  'description' | 'group' | 'defaultValueDescription' | 'hideFromHelp' | 'hideFromConfig'
> & {
  defaultValue?: Value
}
