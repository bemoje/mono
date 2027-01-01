import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'

/**
 * Optional string option. Usage: `-o, --output [path]`. With a default value of `'dist'` and an implicit value of
 * `'.'`, it is `'dist'` when not given, `'.'` for `--output` alone, and `'lib'` for `--output lib`.
 */
export type OptionalOptionOptions = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    /**
     * the value when the option is not given at all, nor by its environment variable: the command line comes first, then
     * the variable, then this. The help shows it as `(default: ...)`.
     */
    defaultValue?: string
    /** what the help shows as the default, in place of the default value itself: `'the current directory'` */
    defaultValueDescription?: string
    /**
     * the value when the option is given without one: `--output` last, or followed by another option. Without it, that
     * is the error `Option --output requires a value`. It is not used when the option is not given: the default value is.
     */
    implicitValue?: string
  }
>
