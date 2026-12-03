import type { ExtendArgumentOptionsBase } from '../lib/internal/ExtendArgumentOptionsBase'

/** Optional variadic argument with array default. Usage: `[name...]` */
export type OptionalVariadicArgumentOptions = ExtendArgumentOptionsBase<{
  defaultValue?: string[]
  defaultValueDescription?: string
}>
