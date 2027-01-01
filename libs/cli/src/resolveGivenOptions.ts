import type { GivenOption } from './types/GivenOption'
import type { Option } from './types/Option'
import { optionValuesOf } from './optionValuesOf'

type Value = ReturnType<typeof optionValuesOf>[string]

/**
 * The options given as they end up, as few entries as say it: a later value has replaced an earlier one, a list has no
 * value twice, what is undone is gone, and so is a flag that ends off. An option is named by its short flag where it has
 * one, and its implicit value is left out. The entries are in the order of `options`, and an option that is not among
 * those is left out.
 */
export function resolveGivenOptions(
  given: readonly GivenOption[],
  options: readonly Option[],
  {
    before = [],
  }: {
    /**
     * what is read ahead of `given`, as a default preset, and ahead of the entries too, which say the same after it as
     * `given` does. So what it gives and is not there in the end is undone, ahead of the values of that option.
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
    return before === undefined ? [] : [undoing(option, [])]
  }
  if (value === false) {
    // off says something only where the flag would else be on
    const isElseOn = before === true || option.defaultValue === true || option.env !== undefined
    return isElseOn ? [undoing(option, [])] : []
  }
  const rawName = option.short ? `-${option.short}` : `--${option.long}`
  const entry = { option, rawName, isNegated: false, values: wordsToSay(option, value) }
  const lost = Array.isArray(value) ? valuesToUndo((before ?? []) as string[], value) : []
  return lost.length ? [undoing(option, lost), entry] : [entry]
}

function undoing(option: Option, values: string[]): GivenOption {
  return { option, rawName: `--no-${option.long}`, isNegated: true, values }
}

// none for a flag, nor where the option alone says the value
function wordsToSay({ implicitValue }: Option, value: Exclude<Value, false>): string[] {
  if (Array.isArray(value)) {
    return [...new Set(value)]
  }
  return value === true || value === implicitValue ? [] : [value]
}

// Those of the list before that would not be where they are in the end: gone,
// or further back, as one that was undone and given again after others
function valuesToUndo(before: readonly string[], inTheEnd: readonly string[]): string[] {
  let staying = 0
  return [...new Set(before)].filter((value) => {
    if (value !== inTheEnd[staying]) {
      return true
    }
    staying++
    return false
  })
}
