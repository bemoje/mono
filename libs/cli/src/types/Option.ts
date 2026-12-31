import type { OptionActionHandler } from './OptionActionHandler'

/** Base descriptor for command-line options with shared properties */
export interface Option {
  type: 'boolean' | 'string'
  flags: string
  short?: string
  long: string
  name: string
  argName?: string
  description?: string
  required?: boolean
  variadic?: boolean
  /**
   * of a boolean option: the help shows `--[no-]<long>`, and the uppercase of a lowercase short flag turns it off, as
   * `--no-<long>` does. No other option can have that letter.
   */
  negate?: boolean
  defaultValue?: boolean | string | string[]
  defaultValueDescription?: string
  /** the value of an option written `[value]` when it is given without one (`--cwd`), which is an error without it */
  implicitValue?: string
  env?: string
  hidden?: boolean
  choices?: string[]
  group?: string
  /**
   * runs in place of the action of the command when the option is given and not negated, also when the command line
   * is invalid, as `--help` does. A default or a value of the environment does not run it.
   */
  action?: OptionActionHandler
  /** set on --help and --version as the command adds them: such an option gives way to one of the user's */
  builtin?: boolean
}
