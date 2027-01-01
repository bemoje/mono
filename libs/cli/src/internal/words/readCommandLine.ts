import type { CommandLine } from './CommandLine'
import type { GivenOption } from '../../types/GivenOption'
import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import type { ReadWord } from './ReadWord'
import { addedTo } from '../values/addedTo'
import { defaultOf } from '../../defaultOf'
import { getCommandOptions } from '../../getCommandOptions'
import { optionValuesOf } from '../../optionValuesOf'
import { readGivenWords } from './readGivenWords'
import { resolveArguments } from './resolveArguments'
import { sort } from '@bemoje/iter/sort'
import { toError } from '@bemoje/fn/toError'

// an unknown option has no name among those of the command
type Problem = { message: string; optionName?: string }

/**
 * Reads the words for a command: the options it takes, the value of each, also where it is not given, and the value of
 * each argument.
 */
export function readCommandLine(
  cmd: ICommand,
  argv: readonly string[],
  /** what make more of the options given before their values are made, each of what the one before returned */
  expansions: readonly ((given: readonly GivenOption[], taking: ICommand) => GivenOption[])[] = []
): CommandLine {
  const options = getCommandOptions(cmd)
  const read = readGivenWords(argv, options)
  const expanded = expandGiven(givenOf(read), expansions, cmd)
  const { expansionError } = expanded
  const given = expanded.given.filter(({ option }) => {
    return !option.isArgument
  })
  const givenValues = optionValuesOf(given)
  const notTyped = valuesNotTyped(cmd, options, givenValues)
  const isKeptByName = keptByName(options)
  const unknown = unknownOf(read, isKeptByName)
  const problems = [...problemsOf(read, isKeptByName), ...notTyped.problems]
  // those that an expansion brings, as a preset, come after those typed
  const positionals = [...positionalsOf(read), ...argumentsOf(expanded.given)]
  const values = {
    ...noValueOfInheritedNames(options),
    ...givenValues,
    ...unknown.values,
    ...notTyped.values,
  }
  return {
    options,
    values: sort(values, valuesBeforeFlags),
    positionals,
    args: resolveArguments(positionals, cmd.arguments),
    given: new Set(Object.keys(givenValues)),
    unknownMessages: unknown.messages,
    valueErrors: messagesOf(problems),
    invalid: optionNamesOf(problems),
    expansionError,
  }
}

function argumentsOf(given: readonly GivenOption[]): string[] {
  return given.flatMap(({ option, values }) => {
    return option.isArgument ? values : []
  })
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
  expansions: readonly ((given: readonly GivenOption[], taking: ICommand) => GivenOption[])[],
  taking: ICommand
): { given: GivenOption[]; expansionError?: string } {
  try {
    const given = expansions.reduce((made, expand) => {
      return expand(made, taking)
    }, typed)
    return { given }
  } catch (error) {
    return { given: typed, expansionError: toError(error).message }
  }
}

// of each option that is not given, and of each list that adds to what is. One
// with a problem has no value
function valuesNotTyped(
  cmd: ICommand,
  options: readonly Option[],
  given: Options
): { values: Options; problems: { message: string; optionName: string }[] } {
  const asked = options
    .filter(({ name, addsToDefault }) => {
      return addsToDefault || !Object.hasOwn(given, name)
    })
    .map((option) => {
      return { name: option.name, ...defaultOf(option, cmd) }
    })
  const values = asked.flatMap(({ name, value, problem }): [string, Options[string]][] => {
    if (problem) {
      return [[name, undefined]]
    }
    if (Object.hasOwn(given, name)) {
      return [[name, addedTo(value, given[name])]]
    }
    return value === undefined ? [] : [[name, value]]
  })
  const problems = asked.flatMap(({ name, problem }) => {
    return problem ? [{ message: problem, optionName: name }] : []
  })
  return { values: Object.fromEntries(values), problems }
}

// whether an unknown option can be a value by its name: a property named
// __proto__ cannot be set, and that of an option is its value
function keptByName(options: readonly Option[]): (name: string) => boolean {
  const taken = new Set([
    '__proto__',
    ...options.map(({ name }) => {
      return name
    }),
  ])
  return (name) => {
    return !taken.has(name)
  }
}

// of each unknown option that is a value by its name
function unknownOf(
  read: readonly ReadWord[],
  isKeptByName: (name: string) => boolean
): { values: Record<string, unknown>; messages: Record<string, string> } {
  const unknown = read.flatMap((item) => {
    return 'unknown' in item && isKeptByName(item.unknown.name) ? [item.unknown] : []
  })
  const values = unknown.map(({ name, value }) => {
    return [name, value]
  })
  const messages = unknown.map(({ name, message }) => {
    return [name, message]
  })
  return { values: Object.fromEntries(values), messages: Object.fromEntries(messages) }
}

// also an unknown option that is no value, which has no other place to be said
function problemsOf(read: readonly ReadWord[], isKeptByName: (name: string) => boolean): Problem[] {
  return read.flatMap((item) => {
    if ('unknown' in item) {
      return isKeptByName(item.unknown.name) ? [] : [{ message: item.unknown.message }]
    }
    return 'problem' in item ? [item.problem] : []
  })
}

function positionalsOf(read: readonly ReadWord[]): string[] {
  return read.flatMap((item) => {
    return 'word' in item ? [item.word] : []
  })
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

function messagesOf(problems: readonly Problem[]): string[] {
  return problems.map(({ message }) => {
    return message
  })
}

function optionNamesOf(problems: readonly Problem[]): Set<string> {
  return new Set(
    problems.flatMap(({ optionName }) => {
      return optionName ?? []
    })
  )
}
