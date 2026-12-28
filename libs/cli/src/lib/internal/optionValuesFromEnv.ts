import type { Option } from '../../types/Option'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'

/** What an environment variable of a boolean option is true for, in any case; it is false for anything else */
const TRUE = /^(t(rue)?|y(es)?|1)$/i

/**
 * The value of each option that is not named in argv (`given`) and whose environment variable (`env`) is set: it wins
 * over the default value of the option, and loses to argv. A boolean option is true for `true`, `t`, `yes`, `y` and
 * `1`. A variadic option gets the parts between commas, trimmed, without the empty ones.
 */
export function optionValuesFromEnv(options: Option[], given: Set<string>): Record<string, unknown> {
  const values: Record<string, unknown> = {}
  for (const option of options) {
    const text = envText(option.env)
    if (text !== undefined && !given.has(option.name)) {
      values[option.name] = valueOf(option, text)
    }
  }
  return values
}

/** The text of the environment variable, when it is set: own only, as `process.env` has the properties of every object */
function envText(name: string | undefined): string | undefined {
  return name === undefined ? undefined : getOwnProperty(process.env, name)
}

/** The text of an environment variable as the value of an option */
function valueOf(option: Option, text: string): boolean | string | string[] {
  if (option.type === 'boolean') {
    return TRUE.test(text)
  }
  if (!option.variadic) {
    return text
  }
  return text
    .split(',')
    .map((part) => {
      return part.trim()
    })
    .filter(Boolean)
}
