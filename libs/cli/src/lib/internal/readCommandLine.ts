import type { CommandLine } from './CommandLine'
import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import { camelCaseOptionNames } from './camelCaseOptionNames'
import { checkOptionValues } from './checkOptionValues'
import { collectVariadicOptionValues } from './collectVariadicOptionValues'
import { getCommandOptions } from '../../getCommandOptions'
import { optionValuesFromEnv } from './optionValuesFromEnv'
import { parseArgs } from 'util'
import { resolveArguments } from './resolveArguments'
import { sort } from '@bemoje/iter/sort'

/**
 * Reads the words for a command: the options it takes, the value of each, with that of an environment variable and
 * the default where it is not given, and the value of each argument.
 */
export function readCommandLine(cmd: ICommand, argv: string[]): CommandLine {
  const options = getCommandOptions(cmd)
  const checked = checkOptionValues(camelCaseOptionNames(argv, options), options)
  const parsed = parseArgs({
    args: checked.argv,
    options: Object.fromEntries(
      options.map((option) => {
        return [option.name, parseArgsOption(option)]
      })
    ),
    allowPositionals: true,
    tokens: true,
    strict: false,
    allowNegative: true,
  })
  const named = parsed.tokens.filter((token) => {
    return token.kind === 'option'
  })
  const given = new Set(
    named.map((token) => {
      return token.name
    })
  )
  const variadic = collectVariadicOptionValues(parsed.tokens, options)
  // A later one wins. parseArgs gives the default of an option that is not given, and the environment has a value
  // only for such an option: it wins over the default
  const values = {
    ...noValueOfInheritedNames(options),
    ...parsed.values,
    ...variadic.values,
    ...optionValuesFromEnv(options, given),
  }

  return {
    options,
    values: sort(values, valuesBeforeFlags),
    positionals: variadic.positionals,
    args: resolveArguments(variadic.positionals, cmd.arguments),
    given,
    rawNames: Object.fromEntries(
      named.map((token) => {
        return [token.name, token.rawName]
      })
    ),
    valueErrors: checked.errors,
    invalid: checked.invalid,
  }
}

/** No value for each option named as a property of every object, which would else be read as its value. */
function noValueOfInheritedNames(options: Option[]): Record<string, undefined> {
  const inherited = options.filter((option) => {
    return option.name in Object.prototype
  })
  return Object.fromEntries(
    inherited.map((option) => {
      return [option.name, undefined]
    })
  )
}

/** An option as `parseArgs` of node takes it. */
function parseArgsOption(option: Option) {
  return {
    type: option.type,
    default: option.defaultValue,
    multiple: !!option.variadic,
    ...(option.short ? { short: option.short } : {}),
  }
}

/** Orders the options by their value: those with a value first, then the flags that are on, then those that are off. */
function valuesBeforeFlags(a: unknown, b: unknown): number {
  return rankOfValue(a) - rankOfValue(b)
}

function rankOfValue(value: unknown): number {
  return typeof value === 'boolean' ? (value ? 1 : 2) : 0
}
