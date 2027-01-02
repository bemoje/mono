import type { ParsedOption } from './types/ParsedOption'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import type { ICommand } from './types/ICommand'
import { addedTo } from './internal/values/addedTo'
import { defaultOf } from './defaultOf'

type Value = Options[string]

/**
 * Get the value of each parsed option, by the name of the option.
 *
 * ```ts
 * const { options } = parseOptions(['--ext', 'ts', '--ext', 'md'], declared)
 * optionValuesOf(options) // { ext: ['ts', 'md'] }
 * ```
 *
 * A later value replaces an earlier one, and the values of a list are put together. A flag that is turned off is false,
 * and an option with a value that is turned off is undefined. An option that was not typed is left out, unless
 * `defaultsOf` fills it in.
 *
 * @throws When `defaultsOf` is given, and a value source has a value that an option cannot use.
 */
export function optionValuesOf(
  parsed: readonly ParsedOption[],
  {
    defaultsOf,
  }: {
    /**
     * Fills in the options that were not typed with the value that they have on the command, from a value source or as
     * their default. A list that adds to its default gets that value first, and then what was typed.
     */
    defaultsOf?: { cmd: ICommand; options: readonly Option[] }
  } = {}
): Options {
  const values = new Map<string, Value>()
  for (const entry of parsed) {
    const { option, isNegated } = entry
    const value = valueAfter(entry, values.get(option.name))
    const isOff = isNegated && option.type !== 'boolean'
    if (isOff || value !== undefined) {
      values.set(option.name, value)
    }
  }
  return Object.fromEntries(defaultsOf ? withDefaults(values, defaultsOf) : values)
}

// it is undefined when nothing was typed, or when an option with a value is
// turned off
function valueAfter({ option, isNegated, values }: ParsedOption, before: Value): Value {
  if (option.type === 'boolean') {
    return !isNegated
  }
  if (isNegated) {
    return undefined
  }
  const converted = option.type === 'number' ? values.map(Number) : values
  return option.variadic
    ? ([...((before ?? []) as (string | number)[]), ...converted] as string[] | number[])
    : (converted[0] ?? option.implicitValue)
}

function withDefaults(
  values: ReadonlyMap<string, Value>,
  { cmd, options }: { cmd: ICommand; options: readonly Option[] }
): Map<string, Value> {
  const filled = new Map(values)
  for (const option of options) {
    const { name, addsToDefault } = option
    if (filled.has(name) && !addsToDefault) {
      continue
    }
    const { value, error } = defaultOf(option, cmd)
    if (error) {
      throw new Error(error)
    }
    const ends = filled.has(name) ? addedTo(value, filled.get(name)) : value
    if (ends !== undefined) {
      filled.set(name, ends)
    }
  }
  return filled
}
