type BuiltinName = 'help' | 'version'

/**
 * The names of the options of a command that it may override. Not a built-in flag, which is told by its name and by
 * being a flag: an option of your own with that name and a value may be.
 */
export type OverridableName<O> = Extract<
  { [K in keyof O]-?: K extends BuiltinName ? (NonNullable<O[K]> extends boolean ? never : K) : K }[keyof O],
  string
>
