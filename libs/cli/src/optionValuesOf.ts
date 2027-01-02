import type { ParsedOption } from './types/ParsedOption'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import type { ICommand } from './types/ICommand'
import { addedTo } from './internal/values/addedTo'
import { defaultOf } from './defaultOf'

type Value = Options[string]

/**
 * The value of each option that is given, by its name: the later one wins, a list grows, and `--no-<long>` turns a flag
 * off. An option with a value that is turned off is in it as undefined. An option that is not given is not in it,
 * unless it is among those of `defaultsOf`.
 */
export function optionValuesOf(
  parsed: readonly ParsedOption[],
  {
    defaultsOf,
  }: {
    /**
     * the options of a command whose value when not typed fills in what is not given, and comes first in a list that
     * adds to it. Throws for one that cannot be used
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

// undefined: it says nothing, or turns off what has a value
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
