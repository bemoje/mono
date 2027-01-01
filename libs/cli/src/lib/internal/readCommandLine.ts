import type { CommandLine } from './CommandLine'
import type { GivenOption } from '../../types/GivenOption'
import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { ReadWord } from './ReadWord'
import { getCommandOptions } from '../../getCommandOptions'
import { optionValuesFromEnv } from './optionValuesFromEnv'
import { optionValuesOf } from '../../optionValuesOf'
import { readGivenWords } from './readGivenWords'
import { resolveArguments } from './resolveArguments'
import { sort } from '@bemoje/iter/sort'
import { toError } from '@bemoje/fn/toError'

/**
 * Reads the words for a command: the options it takes, the value of each, with that of an environment variable and
 * the default where it is not given, and the value of each argument.
 */
export function readCommandLine(
  cmd: ICommand,
  argv: readonly string[],
  /** what the options given are made into before their values are */
  expand?: (given: readonly GivenOption[]) => GivenOption[]
): CommandLine {
  const options = getCommandOptions(cmd)
  const read = readGivenWords(argv, options)
  const { given, expansionError } = expandGiven(givenOf(read), expand)
  const givenValues = optionValuesOf(given)
  const names = new Set(Object.keys(givenValues))
  const unknown = unknownOf(read)
  const positionals = read.flatMap((item) => {
    return 'word' in item ? [item.word] : []
  })
  const problems = problemsOf(read)
  // an option that is not given has its default, and the environment wins over
  // that
  const values = {
    ...noValueOfInheritedNames(options),
    ...givenValues,
    ...Object.fromEntries(
      unknown.map(({ name, value }) => {
        return [name, value]
      })
    ),
    ...defaultValues(options, names),
    ...optionValuesFromEnv(options, names),
  }

  return {
    options,
    values: sort(values, valuesBeforeFlags),
    positionals,
    args: resolveArguments(positionals, cmd.arguments),
    given: names,
    rawNames: Object.fromEntries(
      unknown.map(({ name, rawName }) => {
        return [name, rawName]
      })
    ),
    valueErrors: problems.map(({ message }) => {
      return message
    }),
    invalid: new Set(
      problems.map(({ optionName }) => {
        return optionName
      })
    ),
    expansionError,
  }
}

function givenOf(read: readonly ReadWord[]): GivenOption[] {
  return read.flatMap((item) => {
    return 'given' in item ? [item.given] : []
  })
}

// what is not expanded for an error keeps what was typed, for the action of an
// option
function expandGiven(
  typed: GivenOption[],
  expand: ((given: readonly GivenOption[]) => GivenOption[]) | undefined
): { given: GivenOption[]; expansionError?: string } {
  try {
    return { given: expand ? expand(typed) : typed }
  } catch (error) {
    return { given: typed, expansionError: toError(error).message }
  }
}

// a property of that name cannot be set: it is an error of its own
function unknownOf(read: readonly ReadWord[]) {
  return read.flatMap((item) => {
    return 'unknown' in item && item.unknown.name !== '__proto__' ? [item.unknown] : []
  })
}

function problemsOf(read: readonly ReadWord[]): { message: string; optionName: string }[] {
  return read.flatMap((item) => {
    if ('unknown' in item && item.unknown.name === '__proto__') {
      return [{ message: 'Unknown option --__proto__', optionName: item.unknown.name }]
    }
    return 'problem' in item ? [item.problem] : []
  })
}

function defaultValues(options: readonly Option[], given: ReadonlySet<string>): Record<string, unknown> {
  return Object.fromEntries(
    options
      .filter((option) => {
        return option.defaultValue !== undefined && !given.has(option.name)
      })
      .map((option) => {
        return [option.name, option.defaultValue]
      })
  )
}

// without this, an option named as a property of every object would have that
// property read as its value
function noValueOfInheritedNames(options: readonly Option[]): Record<string, undefined> {
  const inherited = options.filter((option) => {
    return option.name in Object.prototype
  })
  return Object.fromEntries(
    inherited.map((option) => {
      return [option.name, undefined]
    })
  )
}

function valuesBeforeFlags(a: unknown, b: unknown): number {
  return rankOfValue(a) - rankOfValue(b)
}

function rankOfValue(value: unknown): number {
  return typeof value === 'boolean' ? (value ? 1 : 2) : 0
}
