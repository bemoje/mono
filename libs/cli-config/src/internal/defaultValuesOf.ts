import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'

/**
 * The default that holds now of each option, in the shape that a config sets it. A flag without one is off, a
 * list empty, and what else has none is left out, as JSON has no word for it.
 */
export function defaultValuesOf(commands: ReadonlyMap<string, readonly Option[]>): DefaultValues {
  return Object.fromEntries(
    [...commands].map(([key, options]) => {
      return [key, Object.fromEntries(options.flatMap(entryOf))]
    })
  )
}

function entryOf(option: Option): [string, DefaultValues[string][string]][] {
  const value = option.defaultValue ?? valueWithoutDefault(option)
  return value === undefined ? [] : [[option.name, value]]
}

function valueWithoutDefault({ type, variadic }: Option): false | [] | undefined {
  if (type === 'boolean') {
    return false
  }
  return variadic ? [] : undefined
}
