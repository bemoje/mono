import type { ParsedOption } from './types/ParsedOption'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'
import { optionValuesOf } from './optionValuesOf'

type Value = ReturnType<typeof optionValuesOf>[string]

/**
 * The options given as they end up, as few entries as say it: a later value has replaced an earlier one, a list has no
 * value twice, and what ends off is gone. An option is named by its short flag where it has one, and its
 * implicit value is left out. The entries are in the order of `options`, and an option that is not among those is left
 * out. What turns an option off is said only where it would else be on.
 */
export function resolveGivenOptions(
  given: readonly ParsedOption[],
  options: readonly Option[],
  /** what each option has when nothing is given, by its name */
  otherwise: Options
): ParsedOption[] {
  const values = optionValuesOf(given)
  return options.flatMap((option) => {
    // own only: the values have the properties of every object too. Not given
    // says nothing, and off is in the values
    return Object.hasOwn(values, option.name)
      ? entriesOf(option, values[option.name], getOwnProperty(otherwise, option.name))
      : []
  })
}

// off: false for a flag, undefined for an option with a value
function entriesOf(option: Option, value: Value, otherwise: Value): ParsedOption[] {
  if (isOff(value)) {
    return isOff(otherwise) ? [] : [{ option, rawName: `--no-${option.long}`, isNegated: true, values: [] }]
  }
  const rawName = option.short ? `-${option.short}` : `--${option.long}`
  return [{ option, rawName, isNegated: false, values: wordsToSay(option, value) }]
}

function isOff(value: Value): value is undefined | false {
  return value === undefined || value === false
}

// none for a flag, nor where the option alone says the value
function wordsToSay({ implicitValue }: Option, value: Exclude<Value, false | undefined>): string[] {
  if (Array.isArray(value)) {
    return [...new Set<string | number>(value)].map(wordOf)
  }
  return value === true || value === implicitValue ? [] : [wordOf(value)]
}

// the very large and the very small are written with an exponent by String,
// which is no word of a number
function wordOf(value: string | number | true): string {
  const [digits, exponent] = String(value).split('e')
  if (typeof value !== 'number' || exponent === undefined) {
    return String(value)
  }
  const sign = value < 0 ? '-' : ''
  const [whole, fraction = ''] = digits.replace('-', '').split('.')
  const all = whole + fraction
  const point = whole.length + Number(exponent)
  // an exponent is past all the digits, on one side or the other
  return point > 0 ? sign + all.padEnd(point, '0') : `${sign}0.${'0'.repeat(-point)}${all}`
}
