import type { GivenOption } from './types/GivenOption'

type Value = boolean | string | string[]

/**
 * The value of each option that is given, by its name: the later one wins, a list grows, and `--no-<long>` undoes what
 * was given before it. An option that is not given, or that is undone, is not in it: no default, no environment.
 */
export function optionValuesOf(given: readonly GivenOption[]): Record<string, Value> {
  const values = new Map<string, Value>()
  for (const entry of given) {
    const { name } = entry.option
    const value = valueAfter(entry, values.get(name))
    if (value === undefined) {
      values.delete(name)
    } else {
      values.set(name, value)
    }
  }
  return Object.fromEntries(values)
}

// undefined: not given
function valueAfter({ option, isNegated, values }: GivenOption, before: Value | undefined): Value | undefined {
  if (option.type === 'boolean') {
    return !isNegated
  }
  if (!option.variadic) {
    return isNegated ? undefined : (values[0] ?? option.implicitValue)
  }
  const list = (before ?? []) as string[]
  if (!isNegated) {
    return [...list, ...values]
  }
  const left = values.length
    ? list.filter((value) => {
        return !values.includes(value)
      })
    : []
  return left.length ? left : undefined
}
