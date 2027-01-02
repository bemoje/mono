import type { ParsedOption } from '../../types/ParsedOption'

/**
 * What an item of argv means, with its place in argv as the `index`. Short flags that are typed together are one token
 * each.
 *
 * The value of an option is no token of its own: it is among the values of the option.
 */
export type Token = { index: number } & (
  | { parsed: ParsedOption }
  /** An option of the command that was typed with an error, such as without the value that it needs. */
  | {
      error: {
        rawName: string
        message: string
        /** The name of the option in camel case. */
        optionName: string
        /** Whether the command has no such flag, as `--no-output` for an option that cannot be turned off. */
        isNoOption?: boolean
      }
    }
  /** An option that the command does not have, with the error message. */
  | { unknown: { rawName: string; name: string; value: string | boolean; message: string } }
  /** An argument: a value that was typed without a flag. */
  | { argument: string }
  /** The `--` that ends the options. */
  | { isEndOfOptions: true }
)
