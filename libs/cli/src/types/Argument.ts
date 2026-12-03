/** Base descriptor for command-line arguments with shared properties */
export interface Argument {
  usage: string
  name: string
  description?: string
  required?: boolean
  variadic?: boolean
  choices?: string[]
  defaultValue?: string | string[]
  defaultValueDescription?: string
}
