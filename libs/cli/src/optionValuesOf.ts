import type { GivenOption } from './types/GivenOption'

type Value = boolean | string | string[]

/**
 * The value of each option that is given, by its name: the later one wins, a list grows, and a flag is turned off by
 * `--no-<long>`. An option that is not given is not in it: no default, no environment.
 */
export function optionValuesOf(given: readonly GivenOption[]): Record<string, Value> {
  const values = new Map<string, Value>()
  for (const entry of given) {
    const { name } = entry.option
    const value = valueAfter(entry, values.get(name))
    if (value !== undefined) {
      values.set(name, value)
    }
  }
  return Object.fromEntries(values)
}

// undefined: it says nothing
function valueAfter({ option, isNegated, values }: GivenOption, before: Value | undefined): Value | undefined {
  if (option.type === 'boolean') {
    return !isNegated
  }
  if (option.variadic) {
    return [...((before ?? []) as string[]), ...values]
  }
  return values[0] ?? option.implicitValue
}
