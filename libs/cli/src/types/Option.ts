import type { OptionActionHandler } from './OptionActionHandler'

/** Base descriptor for command-line options with shared properties */
export type Option = {
  type: 'boolean' | 'string' | 'number'
  flags: string
  short?: string
  long: string
  name: string
  argName?: string
  description?: string
  required?: boolean
  variadic?: boolean
  /**
   * stands for the arguments of a command where options are handed on, as those of a preset: its values are words of
   * their own
   */
  isArgument?: boolean
  defaultValue?: boolean | string | number | string[] | number[]
  defaultValueDescription?: string
  /** the value of an option written `[value]` when it is given without one (`--cwd`), which is an error without it */
  implicitValue?: string | number
  /** the help leaves the option out */
  hideFromHelp?: boolean
  choices?: string[] | number[]
  /** of a list: what value sources answer and what is given come after the default, no value twice */
  addsToDefault?: boolean
  /** the option has no property in the config of the app and no environment variable */
  hideFromConfig?: boolean
  /**
   * of an option that commands inherit: each has an environment variable of its own for it, named by it. The nearest
   * one that is set counts, up to that of the command that declared the option.
   */
  variablePerCommand?: boolean
  /**
   * of a list: whether the word after those that it has is not one more of them, and is read as an argument. The first
   * value is always of the list.
   */
  listEndsBefore?: (word: string, values: readonly string[]) => boolean
  /**
   * of an option whose values are text: makes a value as it is written into the one that is kept. It is applied to every
   * value given in words and to those of a value source, not to a default or an implicit value. What is allowed is
   * checked against what it makes. What is written again is read again, so it leaves what it has made as it is. What it
   * throws is an error of the command line.
   */
  normalizeValue?: (value: string) => string
  /**
   * throws for a value of a value source that the option does not take: an error that names the option and the source,
   * and says what is thrown. It is given a value that is of the type and among the choices, a list whole. A typed value
   * is not given to it: check that where it is used.
   */
  assertSourceValue?: (value: NonNullable<Option['defaultValue']>) => void
  group?: string
  /**
   * runs in place of the action of the command when the option is given and not negated, also when the command line
   * is invalid, as `--help` does. A default or a value of a source does not run it.
   */
  action?: OptionActionHandler
  /**
   * of an option with an action: where the command line names no subcommand, it runs for the default one, which
   * inherits it, as an option of that command does. Else it stays with the command that has the default, as `--help`.
   */
  runsOnDefaultCommand?: boolean
  /** set on --help and --version as the command adds them: such an option gives way to one of the user's */
  builtin?: boolean
}
