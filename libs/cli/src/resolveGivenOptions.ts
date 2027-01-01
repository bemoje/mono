import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import { optionValuesOf } from './optionValuesOf'

type Value = ReturnType<typeof optionValuesOf>[string]

/**
 * The options given as they end up, as few entries as say it: a later value has replaced an earlier one, a list has no
 * value twice, and a flag that ends off is gone. An option is named by its short flag where it has one, and its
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
     * `given` does. So a flag that it turns on and that ends off is turned off by an entry.
     */
    before?: readonly GivenOption[]
  } = {}
): GivenOption[] {
  const valuesBefore = optionValuesOf(before)
  const values = optionValuesOf([...before, ...given])
  return options.flatMap((option) => {
    return entriesOf(option, valueOf(values, option), valueOf(valuesBefore, option))
  })
}

// own only: the values have the properties of every object too
function valueOf(values: Record<string, Value>, { name }: Option): Value | undefined {
  return Object.hasOwn(values, name) ? values[name] : undefined
}

function entriesOf(option: Option, value: Value | undefined, before: Value | undefined): GivenOption[] {
  if (value === undefined) {
    return []
  }
  if (value === false) {
    // off says something only where the flag would else be on
    const isElseOn = before === true || option.defaultValue === true || option.env !== undefined
    return isElseOn ? [{ option, rawName: `--no-${option.long}`, isNegated: true, values: [] }] : []
  }
  const rawName = option.short ? `-${option.short}` : `--${option.long}`
  return [{ option, rawName, isNegated: false, values: wordsToSay(option, value) }]
}

// none for a flag, nor where the option alone says the value
function wordsToSay({ implicitValue }: Option, value: Exclude<Value, false>): string[] {
  if (Array.isArray(value)) {
    return [...new Set(value)]
  }
  return value === true || value === implicitValue ? [] : [value]
}
