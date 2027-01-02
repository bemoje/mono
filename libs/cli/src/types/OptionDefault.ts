import type { Options } from './Options'
import type { ValueSource } from './ValueSource'
import type { defaultOf } from '../defaultOf'

/**
 * The value that an option has when the user does not type it, and where that value is from. `defaultOf` gives it.
 */
export type OptionDefault = {
  /** The value, or undefined when there is none. */
  value: Options[string]
  /**
   * The value sources that the value is from, the source that was asked last first. It is empty when the value is the
   * default of the option.
   */
  sources: readonly ValueSource[]
  /** Why the value cannot be used, worded as an error of the command line. */
  error?: string
}
