import type { ExtendArgumentOptionsBase } from './ExtendArgumentOptionsBase'

/** What can be set for an argument that takes any number of values, which is declared as `[name...]`. */
export type OptionalVariadicArgumentOptions = ExtendArgumentOptionsBase<{
  /** The values when the argument is not typed. Without a default, it is then an empty list. */
  defaultValue?: string[]
  /** What the help shows in place of the default value, such as `'all files'`. */
  defaultValueDescription?: string
}>
