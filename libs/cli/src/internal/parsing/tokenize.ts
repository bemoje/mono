import type { ParsedOption } from '../../types/ParsedOption'
import type { Option } from '../../types/Option'
import type { Token } from './Token'
import { canBeTurnedOff } from '../options/canBeTurnedOff'
import { isOptionLike } from './isOptionLike'
import { isOptionValue } from './isOptionValue'
import { kebabCase } from 'es-toolkit/string/kebabCase'

// the tokens of one option, and whether the next item of argv is its value
type OptionTokens = { tokens: Token[]; usesNextItem?: boolean }

// the item that is turned into tokens now, and what it needs to know
type Place = {
  index: number
  next: string | undefined
  options: readonly Option[]
  isValue: (item: string | undefined) => item is string
}

/**
 * Splits argv into options with their values, arguments and errors, by the options of a command.
 *
 * With `wholeFlags`, for text that is still being typed, an item is an option only when it is a whole flag, alone or
 * with its value. Every other item is a value or an argument.
 */
export function tokenize(
  argv: readonly string[],
  options: readonly Option[],
  { wholeFlags = false }: { wholeFlags?: boolean } = {}
): Token[] {
  const isOption = (item: string) => {
    return wholeFlags ? isWholeFlag(item, options) : item.startsWith('-') && item !== '-'
  }
  const isValue = wholeFlags
    ? (item: string | undefined): item is string => {
        return item !== undefined && !isOption(item)
      }
    : isOptionValue
  const tokens: Token[] = []
  // the last option that takes a list, as long as values can be added to it
  let list: ParsedOption | undefined

  for (let index = 0; index < argv.length; index++) {
    const item = argv[index]
    if (item === '--' && !wholeFlags) {
      return [...tokens, { index, isEndOfOptions: true }, ...argumentTokensAfter(argv, index)]
    }
    // a list of numbers takes a negative number too, unless its digit is a flag
    const isNegativeOfList = list?.option.type === 'number' && !isOptionLike(item) && !findShort(options, item[1])
    if (!isOption(item) || isNegativeOfList) {
      if (list) {
        list.values.push(item)
      } else {
        tokens.push({ index, argument: item })
      }
      continue
    }
    const place = { index, next: argv[index + 1], options, isValue }
    const option = item.startsWith('--') ? tokenizeLong(item, place) : tokenizeShorts(item, place)
    for (const token of option.tokens) {
      tokens.push(token)
      list = listAfter(token, list)
    }
    index += option.usesNextItem ? 1 : 0
  }
  return tokens
}

function argumentTokensAfter(argv: readonly string[], end: number): Token[] {
  return argv.slice(end + 1).map((item, i) => {
    return { index: end + 1 + i, argument: item }
  })
}

// after an error, values can still be added to the list
function listAfter(token: Token, list: ParsedOption | undefined): ParsedOption | undefined {
  if ('error' in token) {
    return list
  }
  return 'parsed' in token && token.parsed.option.variadic ? token.parsed : undefined
}

function isWholeFlag(item: string, options: readonly Option[]): boolean {
  if (item.startsWith('--')) {
    const { written, value } = splitLong(item)
    const option = findLong(options, written)
    if (option) {
      return value === undefined || option.type !== 'boolean'
    }
    const negated = findNegated(options, written)
    // turning off what cannot be turned off, and a name typed in another case,
    // are meant as an option, so the user gets an error for them
    return negated ? !canBeTurnedOff(negated) || value === undefined : flagMeantBy(written, options) !== undefined
  }
  const option = findShort(options, item[1])
  const isAlone = item.length === 2
  return item.startsWith('-') && !!option && (isAlone || (item[2] === '=' && option.type !== 'boolean'))
}

// `--name` or `--name=value`: the name is at least one character, also a `=`
function splitLong(item: string): { written: string; value?: string } {
  const equalsAt = item.indexOf('=', 3)
  return equalsAt === -1
    ? { written: item.slice(2) }
    : { written: item.slice(2, equalsAt), value: item.slice(equalsAt + 1) }
}

function findLong(options: readonly Option[], written: string): Option | undefined {
  return options.find((option) => {
    return option.long === written
  })
}

function findNegated(options: readonly Option[], written: string): Option | undefined {
  return written.startsWith('no-') ? findLong(options, written.slice(3)) : undefined
}

// a long flag of one letter can be typed with one dash too
function findShort(options: readonly Option[], letter: string): Option | undefined {
  const byShort = options.find((option) => {
    return option.short === letter
  })
  return byShort ?? findLong(options, letter)
}

function tokenizeLong(item: string, place: Place): OptionTokens {
  const { written, value } = splitLong(item)
  const option = findLong(place.options, written)
  if (option) {
    const rawName = `--${option.long}`
    return option.type === 'boolean'
      ? tokenizeFlag(option, rawName, value, place)
      : tokenizeValueOption(option, rawName, value, place)
  }
  const negated = findNegated(place.options, written)
  return negated
    ? tokenizeNegation(negated, value, place)
    : { tokens: [{ index: place.index, unknown: unknownLong(written, value, place.options) }] }
}

// `--no-name` without a value is taken for a flag that is turned off
function unknownLong(written: string, value: string | undefined, options: readonly Option[]) {
  const isNegation = written.startsWith('no-') && value === undefined
  const rawName = `--${written}`
  return {
    rawName,
    name: isNegation ? written.slice(3) : written,
    value: value ?? !isNegation,
    message: unknownMessage(rawName, flagMeantBy(written, options)),
  }
}

function unknownMessage(rawName: string, meant?: string): string {
  const message = `Unknown option ${rawName}`
  return meant ? `${message}. Did you mean ${meant}?` : message
}

// this gives the flag that was typed in another case, such as in camel case
function flagMeantBy(written: string, options: readonly Option[]): string | undefined {
  const typed = kebabCase(written)
  const findByKebab = (kebab: string) => {
    return options.find((option) => {
      return kebabCase(option.long) === kebab
    })
  }
  const option = findByKebab(typed)
  if (option) {
    return `--${option.long}`
  }
  const negated = typed.startsWith('no-') ? findByKebab(typed.slice(3)) : undefined
  return negated && canBeTurnedOff(negated) ? `--no-${negated.long}` : undefined
}

// Short flags can be typed together. The first that needs a value gets the rest
// of the item, or else the next item
function tokenizeShorts(item: string, place: Place): OptionTokens {
  const tokens: Token[] = []
  for (let at = 1; at < item.length; at++) {
    const letter = item[at]
    const rawName = `-${letter}`
    const option = findShort(place.options, letter)
    if (!option) {
      const unknown = { rawName, name: letter, value: true, message: unknownMessage(rawName) }
      tokens.push({ index: place.index, unknown })
    } else if (option.type === 'boolean') {
      tokens.push(optionToken(option, rawName, [], place))
    } else {
      const rest = item.slice(at + 1)
      const value = rest ? rest.replace(/^=/, '') : undefined
      const valueTokens = tokenizeValueOption(option, rawName, value, place)
      return { ...valueTokens, tokens: [...tokens, ...valueTokens.tokens] }
    }
  }
  return { tokens }
}

function tokenizeFlag(option: Option, rawName: string, value: string | undefined, place: Place): OptionTokens {
  return value === undefined
    ? { tokens: [optionToken(option, rawName, [], place)] }
    : unexpectedValueTokens(option, rawName, value, place)
}

function tokenizeValueOption(
  option: Option,
  rawName: string,
  value: string | undefined,
  place: Place
): OptionTokens {
  if (value !== undefined) {
    return { tokens: [optionToken(option, rawName, [value], place)] }
  }
  if (place.isValue(place.next)) {
    return { tokens: [optionToken(option, rawName, [place.next], place)], usesNextItem: true }
  }
  if (needsValue(option)) {
    return errorTokens(option, rawName, `Option --${option.long} requires a value`, place)
  }
  return { tokens: [optionToken(option, rawName, [], place)] }
}

// `--no-name` turns off a flag, or an option with an implicit value
function tokenizeNegation(option: Option, value: string | undefined, place: Place): OptionTokens {
  const rawName = `--no-${option.long}`
  if (!canBeTurnedOff(option)) {
    const message = `Option --${option.long} takes a value and cannot be negated: ${rawName}`
    return errorTokens(option, rawName, message, place, { isNoOption: true })
  }
  return value === undefined
    ? { tokens: [optionToken(option, rawName, [], place, { isNegated: true })] }
    : unexpectedValueTokens(option, rawName, value, place)
}

// the flags tell: an option declared with `<values...>` needs a value when it
// is typed, also when it may be left out
function needsValue(option: Option): boolean {
  const isOptionalVariadic = option.variadic && option.flags.endsWith(']')
  return !isOptionalVariadic && option.implicitValue === undefined
}

function optionToken(
  option: Option,
  rawName: string,
  values: string[],
  { index }: Place,
  { isNegated = false }: { isNegated?: boolean } = {}
): Token {
  const parsed: ParsedOption = { option, rawName, isNegated, values }
  return { index, parsed }
}

function unexpectedValueTokens(option: Option, rawName: string, value: string, place: Place): OptionTokens {
  return errorTokens(option, rawName, `Option ${rawName} does not take a value: ${rawName}=${value}`, place)
}

function errorTokens(
  option: Option,
  rawName: string,
  message: string,
  { index }: Place,
  { isNoOption = false }: { isNoOption?: boolean } = {}
): OptionTokens {
  return { tokens: [{ index, error: { rawName, message, optionName: option.name, isNoOption } }] }
}
