import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'

/** Required string option. Usage: `-f, --file <path>` */
export type RequiredOptionOptions = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** `false`: the option may be left out, and still needs its value when it is given */
    required?: false
  }
>
