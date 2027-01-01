import type { ExtendAddOptionOptionsBase } from '../internal/options/ExtendAddOptionOptionsBase'
import type { Option } from './Option'
import type { OptionValueOf } from './OptionValueOf'
import type { OptionValueType } from './OptionValueType'
import type { Plugins } from './Plugins'

/** Required option accepting variadic values. Usage: `-i, --include <patterns...>` */
export type RequiredVariadicOptionOptions<
  T extends OptionValueType = 'string',
  P extends Plugins = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault'> & {
    /** `'number'`: the values are numbers */
    type?: T
    /** `false`: the option may be left out, and still needs a value when it is given */
    required?: false
    defaultValue?: OptionValueOf<T>[]
    choices?: OptionValueOf<T>[]
    /**
     * an argument that is no option nor the value of one is a value of this option. Its command then
     * declares no arguments, and no other option of it has arguments routed to it.
     */
    routeArgumentsHere?: boolean
  },
  P
>
