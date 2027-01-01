import type { ExtendAddOptionOptionsBase } from '../internal/options/ExtendAddOptionOptionsBase'
import type { Option } from './Option'
import type { OptionValueOf } from './OptionValueOf'
import type { OptionValueType } from './OptionValueType'
import type { Plugins } from './Plugins'

/** Required option with a value. Usage: `-f, --file <path>` */
export type RequiredOptionOptions<
  T extends OptionValueType = 'string',
  P extends Plugins = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** `'number'`: the values are numbers */
    type?: T
    /** `false`: the option may be left out, and still needs its value when it is given */
    required?: false
    defaultValue?: OptionValueOf<T>
    choices?: OptionValueOf<T>[]
  },
  P
>
