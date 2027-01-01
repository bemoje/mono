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
  },
  P
>
