import type { ExtendAddOptionOptionsBase } from '../internal/options/ExtendAddOptionOptionsBase'
import type { Option } from './Option'
import type { OptionValueOf } from './OptionValueOf'
import type { OptionValueType } from './OptionValueType'
import type { Plugins } from './Plugins'

/** Optional option accepting variadic values with defaults. Usage: `-e, --exclude [patterns...]` */
export type OptionalVariadicOptionOptions<
  T extends OptionValueType = 'string',
  P extends Plugins = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault'> & {
    /** `'number'`: the values are numbers */
    type?: T
    defaultValue?: OptionValueOf<T>[]
    defaultValueDescription?: string
    choices?: OptionValueOf<T>[]
    /**
     * an argument that is no option nor the value of one is a value of this option. Its command then
     * declares no arguments, and no other option of it has arguments routed to it.
     */
    routeArgumentsHere?: boolean
  },
  P
>
