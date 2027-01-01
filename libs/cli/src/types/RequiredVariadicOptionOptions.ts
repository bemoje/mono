import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'

/** Required option accepting variadic values. Usage: `-i, --include <patterns...>` */
export type RequiredVariadicOptionOptions = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** `false`: the option may be left out, and still needs a value when it is given */
    required?: false
    /**
     * a word that is no option nor the value of one is a value of this option. Its command then takes no arguments, and
     * no other option of it takes bare words.
     */
    takesBareWords?: boolean
  }
>
