import type { ParsedOption } from './ParsedOption'
import type { parseOptions } from '../parseOptions'
import type { toArgv } from '../toArgv'

/**
 * What the user typed after the name of a command, parsed: the options and the arguments. `parseOptions` gives it, and
 * `toArgv` writes it back as argv.
 */
export type ParsedInput = {
  /** The options, in the order they were typed. An option that was typed twice is there twice. */
  readonly options: readonly ParsedOption[]
  /** The arguments, in the order they were typed. An argument is a value that is typed without a flag. */
  readonly args: readonly string[]
}
