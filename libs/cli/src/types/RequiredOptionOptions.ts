import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/** Required string option. Usage: `-f, --file <path>` */
export type RequiredOptionOptions = ExtendAddOptionOptionsBase<{
  /** `false`: the option may be left out, and still needs its value when it is given */
  required?: false
}>
