import type { ParsedCommandLine } from './ParsedCommandLine'
import type { ICommand } from '../../types/ICommand'
import type { InputTransform } from '../../types/InputTransform'
import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import type { ParsedInput } from '../../types/ParsedInput'
import type { Token } from './Token'
import { addedTo } from '../values/addedTo'
import { defaultOf } from '../../defaultOf'
import { getCommandOptions } from '../../getCommandOptions'
import { inputOf } from './inputOf'
import { optionValuesOf } from '../../optionValuesOf'
import { parseTokens } from './parseTokens'
import { resolveArguments } from './resolveArguments'
import { sort } from '@bemoje/iter/sort'
import { toError } from '@bemoje/fn/toError'

// the error of an unknown option has no `optionName`
type LineError = { message: string; optionName?: string }

/**
 * Parses argv for a command: the value of each option, also of the options that were not typed, and the value of each
 * argument. The errors are in the result.
 */
export function parseCommandLine(
  cmd: ICommand,
  argv: readonly string[],
  /**
   * Change the typed options and arguments before the other values are looked up. Each gets what the one before it
   * returned.
   */
  inputTransforms: readonly InputTransform[] = []
): ParsedCommandLine {
  const options = getCommandOptions(cmd)
  const tokens = parseTokens(argv, options)
  const { input, inputTransformError } = transformInput(inputOf(tokens), inputTransforms, cmd)
  const parsedValues = optionValuesOf(input.options)
  const notTyped = valuesNotTyped(cmd, options, parsedValues)
  const isFreeName = freeNamesOf(options)
  const unknown = unknownOf(tokens, isFreeName)
  const errors = [...errorsOf(tokens, isFreeName), ...notTyped.errors]
  const values = {
    ...noValueOfInheritedNames(options),
    ...parsedValues,
    ...unknown.values,
    ...notTyped.values,
  }
  return {
    options,
    values: sort(values, valuesBeforeFlags),
    args: input.args,
    argumentValues: resolveArguments(input.args, cmd.arguments),
    parsedNames: new Set(Object.keys(parsedValues)),
    unknownMessages: unknown.messages,
    valueErrors: messagesOf(errors),
    invalid: optionNamesOf(errors),
    inputTransformError,
  }
}

// when a transform throws, the input is used as it was typed, so that the
// action of an option such as `--help` can still run
function transformInput(
  typed: ParsedInput,
  inputTransforms: readonly InputTransform[],
  cmd: ICommand
): { input: ParsedInput; inputTransformError?: string } {
  try {
    const input = inputTransforms.reduce((current, transform) => {
      return transform(current, cmd)
    }, typed)
    return { input }
  } catch (error) {
    return { input: typed, inputTransformError: toError(error).message }
  }
}

// This gives the values of the options that were not typed, and of the lists
// that add to their default. An option with an error gets no value
function valuesNotTyped(
  cmd: ICommand,
  options: readonly Option[],
  parsedValues: Options
): { values: Options; errors: { message: string; optionName: string }[] } {
  const asked = options
    .filter(({ name, addsToDefault }) => {
      return addsToDefault || !Object.hasOwn(parsedValues, name)
    })
    .map((option) => {
      return { name: option.name, ...defaultOf(option, cmd) }
    })
  const values = asked.flatMap(({ name, value, error }): [string, Options[string]][] => {
    if (error) {
      return [[name, undefined]]
    }
    if (Object.hasOwn(parsedValues, name)) {
      return [[name, addedTo(value, parsedValues[name])]]
    }
    return value === undefined ? [] : [[name, value]]
  })
  const errors = asked.flatMap(({ name, error }) => {
    return error ? [{ message: error, optionName: name }] : []
  })
  return { values: Object.fromEntries(values), errors }
}

// An unknown option gets a value under a name that no option of the command
// has. A property named `'__proto__'` cannot be set
function freeNamesOf(options: readonly Option[]): (name: string) => boolean {
  const optionNames = new Set([
    '__proto__',
    ...options.map(({ name }) => {
      return name
    }),
  ])
  return (name) => {
    return !optionNames.has(name)
  }
}

// this gives the unknown options that get a value
function unknownOf(
  tokens: readonly Token[],
  isFreeName: (name: string) => boolean
): { values: Record<string, unknown>; messages: Record<string, string> } {
  const unknown = tokens.flatMap((token) => {
    return 'unknown' in token && isFreeName(token.unknown.name) ? [token.unknown] : []
  })
  const values = unknown.map(({ name, value }) => {
    return [name, value]
  })
  const messages = unknown.map(({ name, message }) => {
    return [name, message]
  })
  return { values: Object.fromEntries(values), messages: Object.fromEntries(messages) }
}

// an unknown option that gets no value is an error here, as nothing else says
// it
function errorsOf(tokens: readonly Token[], isFreeName: (name: string) => boolean): LineError[] {
  return tokens.flatMap((token) => {
    if ('unknown' in token) {
      return isFreeName(token.unknown.name) ? [] : [{ message: token.unknown.message }]
    }
    return 'error' in token ? [token.error] : []
  })
}

// an option can be named as a property of every object, such as
// `'constructor'`, and that property would then look like the value of the
// option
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

function messagesOf(errors: readonly LineError[]): string[] {
  return errors.map(({ message }) => {
    return message
  })
}

function optionNamesOf(errors: readonly LineError[]): Set<string> {
  return new Set(
    errors.flatMap(({ optionName }) => {
      return optionName ?? []
    })
  )
}
