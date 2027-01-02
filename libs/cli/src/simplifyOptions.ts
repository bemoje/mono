import type { ParsedOption } from './types/ParsedOption'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'
import { optionValuesOf } from './optionValuesOf'

type Value = ReturnType<typeof optionValuesOf>[string]

/**
 * Get the fewest options that have the same effect as the ones that were typed, such as to show a command line again or
 * to save it.
 *
 * An option that was typed twice is there once, with the value that wins. A list has no value twice. An option that is
 * turned off is left out, unless it would be on when it is not typed. The short flag is used where there is one, and an
 * implicit value is left out.
 *
 * The result has the order of `options`. A typed option that is not among them is left out. An option whose typed value
 * equals its default stays.
 */
export function simplifyOptions(
  parsed: readonly ParsedOption[],
  options: readonly Option[],
  /**
   * The value that each option has when it is not typed, by its name. `optionValuesOf` gives these values when it
   * gets an empty list, and a command to take the defaults of.
   */
  otherwise: Options
): ParsedOption[] {
  const values = optionValuesOf(parsed)
  return options.flatMap((option) => {
    // Only an own property counts, as an option can be named as a property of
    // every object. An option that is not typed is left out, and one that is
    // turned off has a value here
    return Object.hasOwn(values, option.name)
      ? entriesOf(option, values[option.name], getOwnProperty(otherwise, option.name))
      : []
  })
}

// a flag that is off is false, and an option with a value is then undefined
function entriesOf(option: Option, value: Value, otherwise: Value): ParsedOption[] {
  if (isOff(value)) {
    return isOff(otherwise) ? [] : [{ option, rawName: `--no-${option.long}`, isNegated: true, values: [] }]
  }
  const rawName = option.short ? `-${option.short}` : `--${option.long}`
  return [{ option, rawName, isNegated: false, values: valuesToSay(option, value) }]
}

function isOff(value: Value): value is undefined | false {
  return value === undefined || value === false
}

// it is empty for a flag, and when the flag alone already gives the value
function valuesToSay({ implicitValue }: Option, value: Exclude<Value, false | undefined>): string[] {
  if (Array.isArray(value)) {
    return [...new Set<string | number>(value)].map(textOf)
  }
  return value === true || value === implicitValue ? [] : [textOf(value)]
}

// `String` writes a very large or a very small number with an exponent, which
// is not parsed as a number
function textOf(value: string | number | true): string {
  const [digits, exponent] = String(value).split('e')
  if (typeof value !== 'number' || exponent === undefined) {
    return String(value)
  }
  const sign = value < 0 ? '-' : ''
  const [whole, fraction = ''] = digits.replace('-', '').split('.')
  const all = whole + fraction
  const point = whole.length + Number(exponent)
  // the exponent moves the point past all the digits, to one side or the other
  return point > 0 ? sign + all.padEnd(point, '0') : `${sign}0.${'0'.repeat(-point)}${all}`
}
