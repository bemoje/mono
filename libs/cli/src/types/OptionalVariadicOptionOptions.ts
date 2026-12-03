import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/** Optional option accepting variadic values with defaults. Usage: `-e, --exclude [patterns...]` */
export type OptionalVariadicOptionOptions = ExtendAddOptionOptionsBase<{
  defaultValue?: string[]
  defaultValueDescription?: string
}>
