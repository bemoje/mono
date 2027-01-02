import type { ExtendArgumentOptionsBase } from './ExtendArgumentOptionsBase'

/** What can be set for an argument that may be left out, which is declared as `[name]`. */
export type OptionalArgumentOptions = ExtendArgumentOptionsBase<{
  /** The value when the argument is not typed. Without a default, it is then undefined. */
  defaultValue?: string
  /** What the help shows in place of the default value, such as `'the current directory'`. */
  defaultValueDescription?: string
}>
