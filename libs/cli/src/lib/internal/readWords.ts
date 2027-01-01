import type { GivenOption } from '../../types/GivenOption'
import type { Option } from '../../types/Option'
import type { ReadWord } from './ReadWord'
import { isOptionValue } from './isOptionValue'
import { kebabCase } from 'es-toolkit/string/kebabCase'

// what an option word says, and whether it took the next word for its value
type OptionWord = { read: ReadWord[]; takesNext?: boolean }

// the word being read: its place, the word after it, and what may be a value
type Place = {
  index: number
  next: string | undefined
  options: readonly Option[]
  isValue: (word: string | undefined) => word is string
}

/**
 * Reads the words of a command line by the options of a command. With `wholeWords`, for text that is still being
 * typed, an option is only a word of its own or one with its value, and every other word is a value or no option.
 */
export function readWords(
  words: readonly string[],
  options: readonly Option[],
  { wholeWords = false }: { wholeWords?: boolean } = {}
): ReadWord[] {
  const isOption = (word: string) => {
    return wholeWords ? isWholeOption(word, options) : word.startsWith('-') && word !== '-'
  }
  const isValue = wholeWords
    ? (word: string | undefined): word is string => {
        return word !== undefined && !isOption(word)
      }
    : isOptionValue
  const read: ReadWord[] = []
  // the values of the last option that takes a list, while words can add to it
  let list: string[] | undefined

  for (let index = 0; index < words.length; index++) {
    const word = words[index]
    if (word === '--' && !wholeWords) {
      return [...read, { index, isEndOfOptions: true }, ...wordsAfter(words, index)]
    }
    if (!isOption(word)) {
      if (list) {
        list.push(word)
      } else {
        read.push({ index, word })
      }
      continue
    }
    const place = { index, next: words[index + 1], options, isValue }
    const option = word.startsWith('--') ? readLong(word, place) : readShorts(word, place)
    for (const item of option.read) {
      read.push(item)
      list = listAfter(item, list)
    }
    index += option.takesNext ? 1 : 0
  }
  return read
}

function wordsAfter(words: readonly string[], end: number): ReadWord[] {
  return words.slice(end + 1).map((word, i) => {
    return { index: end + 1 + i, word }
  })
}

// a word that is wrong leaves the list that is open as it is
function listAfter(item: ReadWord, list: string[] | undefined): string[] | undefined {
  if ('problem' in item) {
    return list
  }
  return 'given' in item && item.given.option.variadic ? item.given.values : undefined
}

function isWholeOption(word: string, options: readonly Option[]): boolean {
  if (word.startsWith('--')) {
    const { written, value } = splitLong(word)
    const option = findLong(options, written)
    if (option) {
      return value === undefined || option.type === 'string'
    }
    const negated = findNegated(options, written)
    // a name typed in another case is meant as an option, and is to be told so
    return negated
      ? isNegatable(negated) && (value === undefined || !!negated.variadic)
      : flagMeantBy(written, options) !== undefined
  }
  const option = findShort(options, word[1])
  const isAlone = word.length === 2
  return word.startsWith('-') && !!option && (isAlone || (word[2] === '=' && option.type === 'string'))
}

// a flag can always be turned off, what takes a value only when it says so
function isNegatable(option: Option): boolean {
  return option.type === 'boolean' || !!option.negate
}

// `--name` or `--name=value`: the name is at least one letter, which may be =
function splitLong(word: string): { written: string; value?: string } {
  const equalsAt = word.indexOf('=', 3)
  return equalsAt === -1
    ? { written: word.slice(2) }
    : { written: word.slice(2, equalsAt), value: word.slice(equalsAt + 1) }
}

function findLong(options: readonly Option[], written: string): Option | undefined {
  return options.find((option) => {
    return option.long === written
  })
}

function findNegated(options: readonly Option[], written: string): Option | undefined {
  return written.startsWith('no-') ? findLong(options, written.slice(3)) : undefined
}

// a long name of one letter is read after one dash too
function findShort(options: readonly Option[], letter: string): Option | undefined {
  const byShort = options.find((option) => {
    return option.short === letter
  })
  return byShort ?? findLong(options, letter)
}

function readLong(word: string, place: Place): OptionWord {
  const { written, value } = splitLong(word)
  const option = findLong(place.options, written)
  if (option) {
    const rawName = `--${option.long}`
    return option.type === 'boolean'
      ? readFlag(option, rawName, value, place)
      : readValueOption(option, rawName, value, place)
  }
  const negated = findNegated(place.options, written)
  return negated
    ? readNegation(negated, value, place)
    : { read: [{ index: place.index, unknown: unknownLong(written, value, place.options) }] }
}

// `--no-name` without a value reads as a flag that is turned off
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

// the long flag of the option that is typed in another case, as in camel case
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
  return negated && isNegatable(negated) ? `--no-${negated.long}` : undefined
}

// flags given together: the first that takes a value takes the rest of the
// word, or else the next word
function readShorts(word: string, place: Place): OptionWord {
  const read: ReadWord[] = []
  for (let at = 1; at < word.length; at++) {
    const letter = word[at]
    const rawName = `-${letter}`
    const option = findShort(place.options, letter)
    if (!option) {
      const unknown = { rawName, name: letter, value: true, message: unknownMessage(rawName) }
      read.push({ index: place.index, unknown })
    } else if (option.type === 'boolean') {
      read.push(given(option, rawName, [], place))
    } else {
      const rest = word.slice(at + 1)
      const value = rest ? rest.replace(/^=/, '') : undefined
      const taking = readValueOption(option, rawName, value, place)
      return { ...taking, read: [...read, ...taking.read] }
    }
  }
  return { read }
}

function readFlag(option: Option, rawName: string, value: string | undefined, place: Place): OptionWord {
  return value === undefined
    ? { read: [given(option, rawName, [], place)] }
    : refused(option, rawName, value, place)
}

function readValueOption(option: Option, rawName: string, value: string | undefined, place: Place): OptionWord {
  if (value !== undefined) {
    return { read: [given(option, rawName, [value], place)] }
  }
  if (place.isValue(place.next)) {
    return { read: [given(option, rawName, [place.next], place)], takesNext: true }
  }
  if (needsValue(option)) {
    return problem(option, rawName, `Option --${option.long} requires a value`, place)
  }
  return { read: [given(option, rawName, [], place)] }
}

// `--no-name`: takes values out of a list, and nothing else takes a value
function readNegation(option: Option, value: string | undefined, place: Place): OptionWord {
  const rawName = `--no-${option.long}`
  if (!isNegatable(option)) {
    const message = `Option --${option.long} takes a value and cannot be negated: ${rawName}`
    return problem(option, rawName, message, place, { isNoOption: true })
  }
  if (!option.variadic) {
    return value === undefined
      ? { read: [given(option, rawName, [], place, { isNegated: true })] }
      : refused(option, rawName, value, place)
  }
  const next = value === undefined && place.isValue(place.next) ? place.next : undefined
  const first = value ?? next
  const values = first === undefined ? [] : [first]
  return { read: [given(option, rawName, values, place, { isNegated: true })], takesNext: next !== undefined }
}

// by the flags: a <values...> option that may be left out still needs a value
function needsValue(option: Option): boolean {
  const isOptionalVariadic = option.variadic && option.flags.endsWith(']')
  return !isOptionalVariadic && option.implicitValue === undefined
}

function given(
  option: Option,
  rawName: string,
  values: string[],
  { index }: Place,
  { isNegated = false }: { isNegated?: boolean } = {}
): ReadWord {
  const givenOption: GivenOption = { option, rawName, isNegated, values }
  return { index, given: givenOption }
}

function refused(option: Option, rawName: string, value: string, place: Place): OptionWord {
  return problem(option, rawName, `Option ${rawName} does not take a value: ${rawName}=${value}`, place)
}

function problem(
  option: Option,
  rawName: string,
  message: string,
  { index }: Place,
  { isNoOption = false }: { isNoOption?: boolean } = {}
): OptionWord {
  return { read: [{ index, problem: { rawName, message, optionName: option.name, isNoOption } }] }
}
