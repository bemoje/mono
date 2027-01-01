import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

type Value = DefaultValues[string][string]

type ReadDefault = {
  option: Option
  /** where it is in the config */
  place: string
  /** as the option keeps it */
  value: Value
  problems: string[]
}

/** Each value of the `defaults` of a config, read for its option as if it were typed. */
export function readDefaultValues(
  commands: ReadonlyMap<string, readonly Option[]>,
  defaults: DefaultValues
): ReadDefault[] {
  return Object.entries(defaults).flatMap(([key, values]) => {
    return Object.entries(values).map(([name, written]) => {
      // there is one: the schema takes no command or option that there is not
      const option = commands.get(key)!.find((o) => {
        return o.name === name
      })!
      return { option, place: `defaults/${key}/${name}`, ...readAsTyped(option, written) }
    })
  })
}

function readAsTyped(option: Option, written: Value): Pick<ReadDefault, 'value' | 'problems'> {
  // the schema has checked a flag and a number, and no words say an empty list
  if (option.type !== 'string' || (Array.isArray(written) && !written.length)) {
    return { value: written, problems: [] }
  }
  const values = [written].flat().map(String)
  const words = writeOptionWords([{ option, rawName: `--${option.long}`, isNegated: false, values }], {
    longNames: true,
  })
  // the names of the presets are in the same file: what is none is told where
  // they are read
  const checked = option.long === 'presets' ? { ...option, choices: undefined } : option
  const { given, errors } = readOptions(words, [checked])
  return {
    value: optionValuesOf(given)[option.name] as Value,
    problems: errors.map(({ message }) => {
      return message
    }),
  }
}
