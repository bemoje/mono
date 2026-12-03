import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/** Boolean flag option. Usage: `-v, --verbose` */
export type BooleanOptionOptions = ExtendAddOptionOptionsBase<{
  defaultValue?: boolean
  defaultValueDescription?: string
}>
