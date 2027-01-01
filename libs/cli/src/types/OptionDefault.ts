import type { Options } from './Options'
import type { ValueSource } from './ValueSource'

/** What an option has on a command when it is not typed. */
export type OptionDefault = {
  value: Options[string]
  /** those it is from, the last asked first. None: it is the developer's */
  sources: readonly ValueSource[]
  /** why it cannot be used, as an error of the command line says it */
  problem?: string
}
