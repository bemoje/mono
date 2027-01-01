import type { ExtendArgumentOptionsBase } from '../internal/commands/ExtendArgumentOptionsBase'

/** Optional positional argument with string default. Usage: `[name]` */
export type OptionalArgumentOptions = ExtendArgumentOptionsBase<{
  defaultValue?: string
  defaultValueDescription?: string
}>
