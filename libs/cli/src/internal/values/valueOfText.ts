import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import { numberError } from './numberError'

// any other text turns the flag off
const TRUE = /^(t(rue)?|y(es)?|1)$/i

/**
 * Converts a text, such as an environment variable, to the value that it is for an option. A list is split at the
 * commas, without the spaces around each value and without empty values.
 *
 * @throws When the option takes numbers, and a value is no number.
 */
export function valueOfText({ type, variadic }: Option, text: string): Options[string] {
  if (type === 'boolean') {
    return TRUE.test(text)
  }
  const texts = variadic ? partsOf(text) : [text]
  const values = type === 'number' ? texts.map(toNumber) : texts
  // the values of one option are of one type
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

function toNumber(text: string): number {
  const error = numberError(text)
  if (error) {
    throw new Error(error)
  }
  return Number(text)
}
