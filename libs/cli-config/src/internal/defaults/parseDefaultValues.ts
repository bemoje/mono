import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

type Value = DefaultValues[string][string]

type ParsedDefault = {
  option: Option
  /** The keys that lead to the value in the config. */
  place: string[]
  /** The value after the option normalized it. */
  value: Value
  messages: string[]
}

/**
 * Parses each value of the `defaults` in a config as if the user typed it for its option. This normalizes the value,
 * and finds what is wrong with it.
 */
export function parseDefaultValues(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  defaults: DefaultValues
): ParsedDefault[] {
  return Object.entries(defaults).flatMap(([key, values]) => {
    return Object.entries(values).map(([name, written]) => {
      // both are there, because the schema lets no unknown command or option
      // through
      const option = commands.get(key)!.options.find((o) => {
        return o.name === name
      })!
      return { option, place: ['defaults', key, name], ...parseAsTyped(option, written) }
    })
  })
}

function parseAsTyped(option: Option, written: Value): Pick<ParsedDefault, 'value' | 'messages'> {
  // the schema has checked a flag and a number already, and an empty list
  // cannot be typed
  if (option.type !== 'string' || (Array.isArray(written) && !written.length)) {
    return { value: written, messages: [] }
  }
  const values = [written].flat().map(String)
  const typed = { option, rawName: `--${option.long}`, isNegated: false, values }
  const argv = toArgv({ options: [typed], args: [] }, { longNames: true })
  const { options, errors } = parseOptions(argv, [option])
  return {
    value: optionValuesOf(options)[option.name] as Value,
    messages: errors.map(({ message }) => {
      return message
    }),
  }
}
