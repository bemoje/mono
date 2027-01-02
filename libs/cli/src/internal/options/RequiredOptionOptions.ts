import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/** What can be set for an option that needs a value, which is declared as `-f, --file <path>`. */
export type RequiredOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** Whether the value is a text or a number. The default is `'string'`. */
    type?: T
    /** Pass `false` for an option that may be left out. It still needs its value when it is typed. */
    required?: false
    /** The value when the option is not typed and no value source has one. */
    defaultValue?: OptionValueOf<T>
    /** The values that are allowed. Any value is allowed when this is left out. */
    choices?: OptionValueOf<T>[]
  },
  P
>
