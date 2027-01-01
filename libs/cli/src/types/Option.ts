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
  /** of an option that takes a list: a word that is no option nor the value of one is a value of it */
  takesBareWords?: boolean
  defaultValue?: boolean | string | number | string[] | number[]
  defaultValueDescription?: string
  /** the value of an option written `[value]` when it is given without one (`--cwd`), which is an error without it */
  implicitValue?: string | number
  env?: string
  /** the help leaves the option out */
  hideFromHelp?: boolean
  choices?: string[] | number[]
  /** of a list: what is given comes after the default, no value twice, in place of replacing it */
  addsToDefault?: boolean
  /** the option has no property in the config of the app, so its default is the developer's alone */
  hideFromConfig?: boolean
  /**
   * of an option whose values are text: makes a value as it is written into the one that is kept. It is applied to every
   * value given in words, not to a default, an implicit value or a value of the environment. What is allowed is checked
   * against what it makes. What is written again is read again, so it leaves what it has made as it is. What it throws
   * is an error of the command line.
   */
  normalizeValue?: (value: string) => string
  group?: string
  /**
   * runs in place of the action of the command when the option is given and not negated, also when the command line
   * is invalid, as `--help` does. A default or a value of the environment does not run it.
   */
  action?: OptionActionHandler
  /** set on --help and --version as the command adds them: such an option gives way to one of the user's */
  builtin?: boolean
}
