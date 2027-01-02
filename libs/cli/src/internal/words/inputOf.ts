import type { ParsedInput } from '../../types/ParsedInput'
import type { ReadWord } from './ReadWord'

/** Gives the options and the arguments of a command line whose words were read. What is wrong in it is in neither. */
export function inputOf(read: readonly ReadWord[]): ParsedInput {
  return {
    options: read.flatMap((item) => {
      return 'given' in item ? [item.given] : []
    }),
    args: read.flatMap((item) => {
      return 'word' in item ? [item.word] : []
    }),
  }
}
