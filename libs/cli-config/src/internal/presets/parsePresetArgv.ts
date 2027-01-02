import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { isNamingPresets } from './isNamingPresets'
import { presetNamesError } from './presetNamesError'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { roomForArguments } from './roomForArguments'

/**
 * Parses the argv of a preset into options and arguments. The presets that it names are not expanded.
 *
 * @throws When an option is unknown or its value is not valid, when there are more arguments than the command has, and
 * when `--presets` has a name that is not among `names`. The message starts with `preset`.
 */
export function parsePresetArgv(
  preset: string,
  argv: readonly string[],
  {
    command,
    options,
    hintFor,
  }: {
    /** The command that the preset is used on. */
    command: ICommand
    /** The options that a preset of the command can have. */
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
