import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/**
 * What can be set for an option that takes any number of values, which is declared as `-e, --exclude [patterns...]`.
 */
export type OptionalVariadicOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue' | 'addsToDefault'> & {
    /** Whether the values are texts or numbers. The default is `'string'`. */
    type?: T
    /**
     * The values when the option is not typed and no value source has any. Without a default, it is then an empty list.
     */
    defaultValue?: OptionValueOf<T>[]
    /** What the help shows in place of the default value, such as `'all files'`. */
    defaultValueDescription?: string
    /** The values that are allowed. Any value is allowed when this is left out. */
    choices?: OptionValueOf<T>[]
  },
  P
>
