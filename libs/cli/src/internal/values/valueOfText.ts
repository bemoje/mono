import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import { numberProblem } from './numberProblem'

// true for a flag, in any case; anything else is false
const TRUE = /^(t(rue)?|y(es)?|1)$/i

/**
 * The value that a text, as of a variable, is for an option. A list is the parts between commas, trimmed, without the
 * empty ones. Throws for a text that is no number where one is to be.
 */
export function valueOfText({ type, variadic }: Option, text: string): Options[string] {
  if (type === 'boolean') {
    return TRUE.test(text)
  }
  const words = variadic ? partsOf(text) : [text]
  const values = type === 'number' ? words.map(toNumber) : words
  // the values are of one type
  return variadic ? (values as string[]) : values[0]
}

function partsOf(text: string): string[] {
  return text
    .split(',')
    .map((part) => {
      return part.trim()
    })
    .filter(Boolean)
}

function toNumber(word: string): number {
  const problem = numberProblem(word)
  if (problem) {
    throw new Error(problem)
  }
  return Number(word)
}
