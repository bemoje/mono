/** One argument that a command declares: a value that is typed without a flag, such as the file in `cat notes.txt`. */
export type Argument = {
  /** How the argument was declared, and how the help shows it: `<file>`, `[file]`, `<files...>` or `[files...]`. */
  usage: string
  /** The name of the argument, which is its `usage` without brackets and dots. */
  name: string
  /** What the help says about the argument. */
  description?: string
  /** Whether the argument has to be typed, which `<file>` says and `[file]` does not. */
  required?: boolean
  /** Whether the argument takes every value from its place on, as `<files...>` does. */
  variadic?: boolean
  /** The values that are allowed. Any value is allowed when this is left out. */
  choices?: string[]
  /** The value when the argument is not typed. A variadic argument without a default is then an empty list. */
  defaultValue?: string | string[]
  /** What the help shows in place of the default value, such as `'the current directory'`. */
  defaultValueDescription?: string
}
