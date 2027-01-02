import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/** Required option with a value. Usage: `-f, --file <path>` */
export type RequiredOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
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
