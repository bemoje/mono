import type { ParsedOption } from '../../types/ParsedOption'

/**
 * What one word of a command line says, at its place in the words. A word that is the value of an option says nothing
 * of its own: it is among the values of that option.
 */
export type ReadWord = { index: number } & (
  | { given: ParsedOption }
  /** an option that is wrongly given */
  | {
      problem: {
        rawName: string
        message: string
        /** the name of the option at fault */
        optionName: string
        /** what was written is no option of the command, as the negation of one that takes a value */
        isNoOption?: boolean
      }
    }
  /** an option that the command does not have, and what is said of it */
  | { unknown: { rawName: string; name: string; value: string | boolean; message: string } }
  /** a word that is no option, nor the value of one */
  | { word: string }
  /** the `--` that ends the options */
  | { isEndOfOptions: true }
)
