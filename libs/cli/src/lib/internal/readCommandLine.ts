import type { ICommand } from '../../types/ICommand'
import type { Option } from '../../types/Option'
import { camelCaseOptionNames } from './camelCaseOptionNames'
import { checkOptionValues } from './checkOptionValues'
import { collectVariadicOptionValues } from './collectVariadicOptionValues'
import { getCommandOptions } from '../../getCommandOptions'
import { objSortKeys } from '@bemoje/object/objSortKeys'
import { optionValuesFromEnv } from './optionValuesFromEnv'
import { parseArgs } from 'util'
import { resolveArguments } from './resolveArguments'

/** The words of a command line as they were read for a command, before they are checked against what it takes. */
export type CommandLine = {
  /** the options the command takes: its own and those it inherits */
  options: Option[]
  /** the value of every option: that given, else of its environment variable, else its default, else undefined */
  values: Record<string, unknown>
  /** the words that are no option, nor the value of one */
  positionals: string[]
  /** the value of each argument of the command, by its place */
  args: unknown[]
  /** the names of the options that are named in the words, negated ones too */
  given: Set<string>
  /** how each option that is named was written: `-f`, `--file`, `--no-file` */
  rawNames: Record<string, string>
  /** what is wrong with the value of an option, as one that is missing */
  valueErrors: string[]
  /** the names of the options whose value is wrong */
  invalid: Set<string>
}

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
  const values = { ...parsed.values, ...variadic.values, ...optionValuesFromEnv(options, given) }

  return {
    options,
    values: objSortKeys(values, valuesBeforeFlags),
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
function valuesBeforeFlags(a: [string, unknown], b: [string, unknown]): number {
  return a[1] === false ? 1 : b[1] === false ? -1 : a[1] === true ? 1 : b[1] === true ? -1 : 0
}
