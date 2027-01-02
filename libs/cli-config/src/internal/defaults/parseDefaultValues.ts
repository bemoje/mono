import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

type Value = DefaultValues[string][string]

type ParsedDefault = {
  option: Option
  /** where it is in the config */
  place: string[]
  /** as the option keeps it */
  value: Value
  messages: string[]
}

/** Each value of the `defaults` of a config, read for its option as if it were typed. */
export function parseDefaultValues(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  defaults: DefaultValues
): ParsedDefault[] {
  return Object.entries(defaults).flatMap(([key, values]) => {
    return Object.entries(values).map(([name, written]) => {
      // there is one: the schema takes no command or option that there is not
      const option = commands.get(key)!.options.find((o) => {
        return o.name === name
      })!
      return { option, place: ['defaults', key, name], ...parseAsTyped(option, written) }
    })
  })
}

function parseAsTyped(option: Option, written: Value): Pick<ParsedDefault, 'value' | 'messages'> {
  // the schema has checked a flag and a number, and no words say an empty list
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
