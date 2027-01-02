type BuiltinName = 'help' | 'version'

/**
 * The names of the options that a command can override: all but the built-in `--help` and `--version`.
 *
 * An option of your own with one of those two names can be overridden when it takes a value. A flag cannot, because its
 * type is that of the built-in one.
 */
export type OverridableName<O> = Extract<
  { [K in keyof O]-?: K extends BuiltinName ? (NonNullable<O[K]> extends boolean ? never : K) : K }[keyof O],
  string
>
