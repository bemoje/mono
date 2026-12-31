import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/** Required option accepting variadic values. Usage: `-i, --include <patterns...>` */
export type RequiredVariadicOptionOptions = ExtendAddOptionOptionsBase<{
  /** `false`: the option may be left out, and still needs a value when it is given */
  required?: false
}>
