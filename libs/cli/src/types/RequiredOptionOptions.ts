import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'
import type { OptionValueOf } from './OptionValueOf'
import type { OptionValueType } from './OptionValueType'

/** Required option with a value. Usage: `-f, --file <path>` */
export type RequiredOptionOptions<T extends OptionValueType = 'string'> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** `'number'`: the values are numbers */
    type?: T
    /** `false`: the option may be left out, and still needs its value when it is given */
    required?: false
    defaultValue?: OptionValueOf<T>
    choices?: OptionValueOf<T>[]
  }
>
