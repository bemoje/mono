import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Option } from '../../types/Option'
import type { OptionValueOf } from '../../types/OptionValueOf'
import type { OptionValueType } from '../../types/OptionValueType'
import type { PluginApis } from '../../types/PluginApis'

/**
 * Option with an optional value. Usage: `-o, --output [path]`. With a default value of `'dist'` and an implicit value
 * of `'.'`, it is `'dist'` when not given, `'.'` for `--output` alone, `'lib'` for `--output lib`, and nothing for
 * `--no-output`.
 */
export type OptionalOptionOptions<
  T extends OptionValueType = 'string',
  P extends PluginApis = {},
> = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /** `'number'`: the values are numbers */
    type?: T
    /**
     * the value when the option is not given at all, nor by a value source: the command line comes first, then the
     * sources, then this. The help shows it as `(default: ...)`.
     */
    defaultValue?: OptionValueOf<T>
    /** what the help shows as the default, in place of the default value itself: `'the current directory'` */
    defaultValueDescription?: string
    /**
     * the value when the option is given without one: `--output` last, or followed by another option. Without it, that
     * is the error `Option --output requires a value`. It is not used when the option is not given: the default value is.
     * With it, `--no-output` turns the option off.
     */
    implicitValue?: OptionValueOf<T>
    choices?: OptionValueOf<T>[]
  },
  P
>
