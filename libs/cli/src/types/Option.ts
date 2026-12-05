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
  negate?: boolean
  defaultValue?: boolean | string | string[]
  defaultValueDescription?: string
  env?: string
  hidden?: boolean
  choices?: string[]
  group?: string
  /** set on --help, --debug and --version as the command adds them: such an option gives way to one of the user's */
  builtin?: boolean
}
