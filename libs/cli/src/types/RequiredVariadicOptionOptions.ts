import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'
import type { OptionValueOf } from './OptionValueOf'
import type { OptionValueType } from './OptionValueType'

/** Required option accepting variadic values. Usage: `-i, --include <patterns...>` */
export type RequiredVariadicOptionOptions<T extends OptionValueType = 'string'> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault'> & {
    /** `'number'`: the values are numbers */
    type?: T
    /** `false`: the option may be left out, and still needs a value when it is given */
    required?: false
    defaultValue?: OptionValueOf<T>[]
    choices?: OptionValueOf<T>[]
    /**
     * a word that is no option nor the value of one is a value of this option. Its command then takes no arguments, and
     * no other option of it takes bare words.
     */
    takesBareWords?: boolean
  }
>
