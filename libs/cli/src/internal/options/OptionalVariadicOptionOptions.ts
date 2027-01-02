import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { Plugins } from '../../types/Plugins'

/** Optional option accepting variadic values with defaults. Usage: `-e, --exclude [patterns...]` */
export type OptionalVariadicOptionOptions<
  T extends OptionValueType = 'string',
  P extends Plugins = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault' | 'listEndsBefore'> & {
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
