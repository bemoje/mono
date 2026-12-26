import type { Option } from '../../types/Option'
import { isOptionLike } from './isOptionLike'
import { isOptionValue } from './isOptionValue'

/** What is wrong with how an option is given, and the name of that option */
type Problem = { message: string; optionName: string }

/** What the check of a word gives: the words to keep for it, how many words of argv it read, and what is wrong */
type Checked = { keep: string[]; read: number; problem?: Problem }

/**
 * Check, before node's parseArgs sees them, the options in argv (long names camelCased) against what they take, which
 * parseArgs in its non-strict mode does not do. Returns argv without the words that are wrong, the errors for them,
 * and the names of the options they named.
 *
 * - an option that takes a value, given without one (at the end, or followed by another option or `--`), is an
 *   error, where parseArgs would make it `true` or take the next option as its value; an optional variadic option
 *   (`[values...]`) may be given without values and is then an empty array, and so may an option with an
 *   `implicitValue`, which is then its value
 * - a boolean flag given a value with `=` is an error, where parseArgs would make it that string
 * - `--no-<name>` of an option that takes a value is an error, where parseArgs would make it `false`
 * - `-s=value` of a short option that takes a value gives it `value`, where parseArgs would give it `=value`
 */
export function checkOptionValues(
  argv: string[],
  options: Option[]
): { argv: string[]; errors: string[]; invalid: Set<string> } {
  const kept: string[] = []
  const problems: Problem[] = []
  let index = 0
  while (index < argv.length && argv[index] !== '--') {
    const { keep, read, problem } = checkWord(argv[index], argv[index + 1], options)
    kept.push(...keep)
    if (problem) {
      problems.push(problem)
    }
    index += read
  }
  return {
    argv: [...kept, ...argv.slice(index)],
    errors: problems.map((problem) => {
      return problem.message
    }),
    invalid: new Set(
      problems.map((problem) => {
        return problem.optionName
      })
    ),
  }
}

function checkWord(word: string, next: string | undefined, options: Option[]): Checked {
  if (word.startsWith('--')) {
    return checkLong(word, next, options)
  }
  return isOptionLike(word) ? checkShorts(word, next, options) : { keep: [word], read: 1 }
}

/** Check a word `--name`, `--name=value` or `--no-name` */
function checkLong(word: string, next: string | undefined, options: Option[]): Checked {
  const equalsAt = word.indexOf('=')
  const hasValue = equalsAt !== -1
  const name = hasValue ? word.slice(2, equalsAt) : word.slice(2)
  // parseArgs leaves it out of its values, where an unknown option is found
  if (name === '__proto__') {
    return { keep: [], read: 1, problem: { message: 'Unknown option --__proto__', optionName: name } }
  }
  const option = options.find((o) => {
    return o.name === name
  })
  const negated =
    !option && name.startsWith('no-')
      ? options.find((o) => {
          return o.name === name.slice(3)
        })
      : undefined

  if (option?.type === 'boolean' && hasValue) {
    const written = `--${option.long}${word.slice(equalsAt)}`
    return rejected(option, `Option --${option.long} does not take a value: ${written}`)
  }
  if (negated?.type === 'string') {
    return rejected(negated, `Option --${negated.long} takes a value and cannot be negated: --no-${negated.long}`)
  }
  if (option?.type !== 'string' || hasValue) {
    return { keep: [word], read: 1 }
  }
  return checkValueAfter(option, next, { word, flagsBefore: [] })
}

/** Check a short flag, or flags given together: the first that takes a value takes the rest of the word, or the next one */
function checkShorts(word: string, next: string | undefined, options: Option[]): Checked {
  for (let at = 1; at < word.length; at++) {
    const option = options.find((o) => {
      return o.short === word[at]
    })
    if (option?.type !== 'string') {
      continue
    }
    const flagsBefore = at > 1 ? [word.slice(0, at)] : []
    const rest = word.slice(at + 1)
    if (!rest) {
      return checkValueAfter(option, next, { word, flagsBefore })
    }
    // parseArgs would take `=value` whole for its value
    return { keep: rest.startsWith('=') ? [...flagsBefore, `--${option.name}${rest}`] : [word], read: 1 }
  }
  return { keep: [word], read: 1 }
}

/**
 * Check an option that takes a value and is written last in a word, without one: the next word is its value, or it
 * has its implicit value, or none where it needs none. `flagsBefore` is the short flags written before it, as a word.
 */
function checkValueAfter(
  option: Option,
  next: string | undefined,
  { word, flagsBefore }: { word: string; flagsBefore: string[] }
): Checked {
  if (isOptionValue(next)) {
    return { keep: [word, next], read: 2 }
  }
  if (needsValue(option)) {
    return rejected(option, `Option --${option.long} requires a value`, flagsBefore)
  }
  const hasImplicitValue = option.implicitValue !== undefined
  return {
    keep: hasImplicitValue ? [...flagsBefore, `--${option.name}=${option.implicitValue}`] : [word],
    read: 1,
  }
}

/** Whether an option must be given a value: any that takes one, but an optional variadic one and one with an implicit value */
function needsValue(option: Option): boolean {
  const isOptionalVariadic = option.variadic && !option.required
  return option.type === 'string' && !isOptionalVariadic && option.implicitValue === undefined
}

/** A word that is not kept, for what is wrong with the option it names */
function rejected(option: Option, message: string, keep: string[] = []): Checked {
  return { keep, read: 1, problem: { message, optionName: option.name } }
}
