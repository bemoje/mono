import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'
import { numberProblem } from './numberProblem'

// true for a boolean option, in any case; anything else is false
const TRUE = /^(t(rue)?|y(es)?|1)$/i

/**
 * The value of each option that is not named in argv (`given`) and whose environment variable is set: it wins over
 * the default value of the option, and loses to argv. A boolean option is true for `'true'`, `'t'`, `'yes'`, `'y'` and
 * `'1'`. A variadic option gets the parts between commas, trimmed, without the empty ones. A text that is no number,
 * where one is to be, is a problem in place of a value.
 */
export function optionValuesFromEnv(
  options: readonly Option[],
  given: ReadonlySet<string>
): { values: Options; problems: { message: string; optionName: string }[] } {
  const values: Options = {}
  const problems: { message: string; optionName: string }[] = []
  for (const option of options) {
    const text = envText(option.env)
    if (text === undefined || given.has(option.name)) {
      continue
    }
    const message = envProblem(option, text)
    if (message) {
      problems.push({ message, optionName: option.name })
    } else {
      values[option.name] = valueOf(option, text)
    }
  }
  return { values, problems }
}

// own only: the environment has the properties of every object too
function envText(name: string | undefined): string | undefined {
  return name === undefined ? undefined : getOwnProperty(process.env, name)
}

function envProblem(option: Option, text: string): string | undefined {
  if (option.type !== 'number') {
    return undefined
  }
  const [message] = wordsOf(option, text).flatMap((word) => {
    return numberProblem(option, word) ?? []
  })
  return message
}

function valueOf(option: Option, text: string): Options[string] {
  if (option.type === 'boolean') {
    return TRUE.test(text)
  }
  const words = wordsOf(option, text)
  const read = option.type === 'number' ? words.map(Number) : words
  return option.variadic ? read : read[0]
}

function wordsOf({ variadic }: Option, text: string): string[] {
  if (!variadic) {
    return [text]
  }
  return text
    .split(',')
    .map((part) => {
      return part.trim()
    })
    .filter(Boolean)
}
