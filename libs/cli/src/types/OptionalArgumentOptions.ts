import type { ExtendArgumentOptionsBase } from '../lib/internal/ExtendArgumentOptionsBase'

/** Optional positional argument with string default. Usage: `[name]` */
export type OptionalArgumentOptions = ExtendArgumentOptionsBase<{
  defaultValue?: string
  defaultValueDescription?: string
}>
