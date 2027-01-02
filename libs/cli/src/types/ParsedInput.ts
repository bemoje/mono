import type { ParsedOption } from './ParsedOption'

/** Holds what the user typed after the name of a command, so that options and arguments are handed on together. */
export type ParsedInput = {
  /** The options in the order they were typed, one entry for each time an option was typed. */
  readonly options: readonly ParsedOption[]
  /** The arguments in the order they were typed: what is neither an option nor the value of one. */
  readonly args: readonly string[]
}
