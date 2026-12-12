import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'

/**
 * Optional string option. Usage: `-o, --output [path]`. With `defaultValue: 'dist'` and `implicitValue: '.'`, it is
 * `'dist'` when not given, `'.'` for `--output` alone, and `'lib'` for `--output lib`.
 */
export type OptionalOptionOptions = ExtendAddOptionOptionsBase<{
  /**
   * the value when the option is not given at all, nor by its `env` variable: argv comes first, then the variable,
   * then this. The help shows it as `(default: ...)`.
   */
  defaultValue?: string
  /** what the help shows as the default, in place of `defaultValue` itself: `'the current directory'` */
  defaultValueDescription?: string
  /**
   * the value when the option is given without one: `--output` last, or followed by another option. Without it, that
   * is the error `Option --output requires a value`. It is not used when the option is not given: `defaultValue` is.
   */
  implicitValue?: string
}>
