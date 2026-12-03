import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/** Optional string option with default. Usage: `-o, --output [path]` */
export type OptionalOptionOptions = ExtendAddOptionOptionsBase<{
  defaultValue?: string
  defaultValueDescription?: string
}>
