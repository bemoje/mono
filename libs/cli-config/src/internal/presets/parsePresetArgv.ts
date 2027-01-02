import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { isNamingPresets } from './isNamingPresets'
import { presetNamesError } from './presetNamesError'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { roomForArguments } from './roomForArguments'

/**
 * Reads the words of a preset, which the message calls `preset`. A word that is no option nor the value of one is an
 * argument of the command, where it takes one more. Throws for any other word that is no option it may hold nor the
 * value of one, and for a name that is none of `names`.
 */
export function parsePresetArgv(
  preset: string,
  argv: readonly string[],
  {
    command,
    options,
    hintFor,
  }: {
    /** that whose preset it is read as */
    command: ICommand
    /** those that a preset is read by */
    options: readonly Option[]
    hintFor?: (item: string) => string | undefined
  },
  names: readonly string[]
): ParsedInput {
  const fail = (message: string, item?: string): never => {
    const hint = item === undefined ? undefined : hintFor?.(item)
    throw new Error([`${preset} ${message}`, ...(hint ? [hint] : [])].join('\n'))
  }
  const { options: parsed, args, errors } = parseOptions(argv, options)
  const [error] = errors
  if (error) {
    fail(`cannot be parsed: ${error.message}`, error.rawName)
  }
  const argument = args[roomForArguments(command)]
  if (argument !== undefined) {
    fail(`has an argument too many: ${argument}`, argument)
  }
  for (const entry of parsed) {
    const message = isNamingPresets(entry) ? presetNamesError(entry, names) : undefined
    if (message) {
      fail(`cannot be parsed: ${message}`)
    }
  }
  return { options: parsed, args }
}
