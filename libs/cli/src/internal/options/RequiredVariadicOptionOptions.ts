import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/** What can be set for an option that takes one value or more, which is declared as `-i, --include <patterns...>`. */
export type RequiredVariadicOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault'> & {
    /** Whether the values are texts or numbers. The default is `'string'`. */
    type?: T
    /** Pass `false` for an option that may be left out. It still needs a value when it is typed. */
    required?: false
    /** The values when the option is not typed and no value source has any. */
    defaultValue?: OptionValueOf<T>[]
    /** The values that are allowed. Any value is allowed when this is left out. */
    choices?: OptionValueOf<T>[]
  },
  P
>
