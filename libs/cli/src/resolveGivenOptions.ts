import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import { optionValuesOf } from './optionValuesOf'

type Value = ReturnType<typeof optionValuesOf>[string]

/**
 * The options given as they end up, as few entries as say it: a later value has replaced an earlier one, a list has no
 * value twice, and what ends off is gone. An option is named by its short flag where it has one, and its
 * implicit value is left out. The entries are in the order of `options`, and an option that is not among those is left
 * out.
 */
export function resolveGivenOptions(
  given: readonly GivenOption[],
  options: readonly Option[],
  {
    before = [],
  }: {
    /**
     * what is read ahead of `given`, as a default preset, and ahead of the entries too, which say the same after it as
     * `given` does. So what it turns on and that ends off is turned off by an entry.
     */
    before?: readonly GivenOption[]
  } = {}
): GivenOption[] {
  const valuesBefore = optionValuesOf(before)
  const values = optionValuesOf([...before, ...given])
  return options.flatMap((option) => {
    // not given says nothing, and off is in the values
    const isGiven = Object.hasOwn(values, option.name)
    return isGiven ? entriesOf(option, values[option.name], valueOf(valuesBefore, option)) : []
  })
}

// own only: the values have the properties of every object too
function valueOf(values: Record<string, Value>, { name }: Option): Value {
  return Object.hasOwn(values, name) ? values[name] : undefined
}

// off: false for a flag, undefined for an option with a value
function entriesOf(option: Option, value: Value, before: Value): GivenOption[] {
  if (value === undefined || value === false) {
    return isElseOn(option, before)
      ? [{ option, rawName: `--no-${option.long}`, isNegated: true, values: [] }]
      : []
  }
  const rawName = option.short ? `-${option.short}` : `--${option.long}`
  return [{ option, rawName, isNegated: false, values: wordsToSay(option, value) }]
}

// off says something only where the option would else be on
function isElseOn({ type, defaultValue, env }: Option, before: Value): boolean {
  if (env !== undefined) {
    return true
  }
  return type === 'boolean'
    ? before === true || defaultValue === true
    : before !== undefined || defaultValue !== undefined
}

// none for a flag, nor where the option alone says the value
function wordsToSay({ implicitValue }: Option, value: Exclude<Value, false | undefined>): string[] {
  if (Array.isArray(value)) {
    return [...new Set<string | number>(value)].map(String)
  }
  return value === true || value === implicitValue ? [] : [String(value)]
}
