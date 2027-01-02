import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/**
 * What can be set for an option with one value that may be left out, which is declared as `-o, --output [path]`.
 *
 * With the default `'dist'` and the implicit value `'.'`, the value is `'dist'` when the option is not typed, `'.'` for
 * `--output` alone, `'lib'` for `--output lib`, and undefined for `--no-output`.
 */
export type OptionalOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** Whether the value is a text or a number. The default is `'string'`. */
    type?: T
    /** The value when the option is not typed and no value source has one. The help shows it as `(default: ...)`. */
    defaultValue?: OptionValueOf<T>
    /** What the help shows in place of the default value, such as `'the current directory'`. */
    defaultValueDescription?: string
    /**
     * The value when the option is typed without one: `--output` as the last item, or before another option. It also
     * allows `--no-output`, which turns the option off.
     *
     * Without it, `--output` alone is the error `Option --output requires a value`.
     */
    implicitValue?: OptionValueOf<T>
    /** The values that are allowed. Any value is allowed when this is left out. */
    choices?: OptionValueOf<T>[]
  },
  P
>
