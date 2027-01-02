import type { OptionActionHandler } from './OptionActionHandler'

/** One option that a command declares, such as `-o, --output <path>`. */
export type Option = {
  /** What a typed value is converted to. A `'boolean'` option is a flag, which takes no value. */
  type: 'boolean' | 'string' | 'number'
  /** How the option was declared, and how the help shows it: `-o, --output <path>`. */
  flags: string
  /** The short flag without its dash: `'o'`. */
  short?: string
  /** The long flag without its dashes: `'dry-run'`. */
  long: string
  /** The long flag in camel case: `'dryRun'`. The value of the option is found under this name. */
  name: string
  /** What `flags` calls the value, without brackets and dots: `'path'`. A flag has none. */
  argName?: string
  /** What the help says about the option. */
  description?: string
  /** Whether it is an error when the option has no value, neither typed nor from a value source or a default. */
  required?: boolean
  /** Whether the option takes a list of values: `--ext ts md`. */
  variadic?: boolean
  /** The value when the user does not type the option and no value source has one. */
  defaultValue?: boolean | string | number | string[] | number[]
  /** What the help shows in place of the default value, such as `'the current directory'`. */
  defaultValueDescription?: string
  /**
   * The value when the option is typed without one, as in `--open` alone.
   *
   * Only an option that is declared as `[value]` can have it. Without it, typing such an option without a value is an
   * error. With it, `--no-open` turns the option off.
   */
  implicitValue?: string | number
  /** Whether the help and Tab completion leave the option out. The option can still be typed. */
  hideFromHelp?: boolean
  /** The values that are allowed. Any value is allowed when this is left out. */
  choices?: string[] | number[]
  /**
   * Whether the values of a list are added to its default, and do not replace it. A value that is there already is not
   * added again.
   */
  addsToDefault?: boolean
  /**
   * Whether the option can only be typed: it has no environment variable, and no place in the config file or in a
   * preset.
   */
  hideFromConfig?: boolean
  /**
   * Changes each typed value to the form that the program uses, such as lower case. Only an option with text values can
   * have it.
   *
   * It runs before the `choices` are checked, on every typed value and on every value of a value source. It does not
   * run on a default or an implicit value. A value that is saved and parsed again is normalized again, so a second time
   * must change nothing.
   *
   * What it throws is reported as an error of the command line.
   */
  normalizeValue?: (value: string) => string
  /**
   * Checks a value that comes from a value source, such as a config file. Throw an error to refuse it: the command line
   * then has an error with that message, the option and the source.
   *
   * It gets a value of the right type that is among the `choices`, and it gets a list whole. It is not called for a
   * typed value: check that in the action.
   */
  assertSourceValue?: (value: NonNullable<Option['defaultValue']>) => void
  /** The heading that the help lists the option under: `'output'` is shown as "Output Options". */
  group?: string
  /**
   * Runs in place of the action of the command when the option is typed, as `--help` does.
   *
   * It also runs when the command line has errors. It does not run when the option is turned off, or for a default or a
   * value of a value source.
   */
  action?: OptionActionHandler
  /**
   * Whether the command added the option by itself, as it does `--help` and `--version`. Such an option gives way to an
   * option of your own.
   */
  builtin?: boolean
}
