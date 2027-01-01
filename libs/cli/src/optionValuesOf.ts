import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import { afterDefault } from './lib/internal/afterDefault'

type Value = Options[string]

/**
 * The value of each option that is given, by its name: the later one wins, a list grows, and `--no-<long>` turns a flag
 * off. An option with a value that is turned off is in it as undefined. An option that is not given is not in it: no
 * default, no environment.
 */
export function optionValuesOf(
  given: readonly GivenOption[],
  {
    defaultsOf = [],
  }: {
    /** the options whose default fills in what is not given, and comes first in a list that adds to it */
    defaultsOf?: readonly Option[]
  } = {}
): Options {
  const values = new Map<string, Value>()
  for (const entry of given) {
    const { option, isNegated } = entry
    const value = valueAfter(entry, values.get(option.name))
    const isOff = isNegated && option.type !== 'boolean'
    if (isOff || value !== undefined) {
      values.set(option.name, value)
    }
  }
  return Object.fromEntries(withDefaults(values, defaultsOf))
}

// undefined: it says nothing, or turns off what has a value
function valueAfter({ option, isNegated, values }: GivenOption, before: Value): Value {
  if (option.type === 'boolean') {
    return !isNegated
  }
  if (isNegated) {
    return undefined
  }
  const read = option.type === 'number' ? values.map(Number) : values
  return option.variadic
    ? ([...((before ?? []) as (string | number)[]), ...read] as string[] | number[])
    : (read[0] ?? option.implicitValue)
}

function withDefaults(values: ReadonlyMap<string, Value>, options: readonly Option[]): Map<string, Value> {
  const filled = new Map(values)
  for (const option of options) {
    const { name, defaultValue } = option
    if (filled.has(name)) {
      filled.set(name, afterDefault(option, filled.get(name)))
    } else if (defaultValue !== undefined) {
      filled.set(name, defaultValue)
    }
  }
  return filled
}
