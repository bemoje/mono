import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsByLines } from './PresetsByLines'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { presetOptionsOf } from './presetOptionsOf'
import { parsePresetArgv } from './parsePresetArgv'
import { splitWords } from '../../splitWords'
import { toError } from '@bemoje/fn/toError'

// in JSON, a backslash that is not written twice can make such a character, as
// it does before a b or an n
const CONTROL_CHARACTER = /\p{Cc}/u

/**
 * Parses the `line` of a preset into options and arguments. The presets that it names are not expanded.
 *
 * @throws When the line cannot be parsed. The message starts with `what`.
 */
export function parsePresetLine(
  { command, hintFor, lines }: PresetsByLines,
  what: string,
  line: string
): ParsedInput {
  const settings = {
    command,
    options: presetOptionsOf(command),
    hintFor: (item: string) => {
      return hintFor?.(item, command)
    },
  }
  return parsePresetArgv(what, argvOfLine(what, line, command), settings, Object.keys(lines))
}

function argvOfLine(what: string, line: string, command: ICommand): string[] {
  const control = CONTROL_CHARACTER.exec(line)?.[0]
  if (control) {
    // this is how the user types the command, after the name of the app
    const presetsCommand = `${getCommandAndAncestors(command).at(-1)!.name} presets`
    throw new Error(
      `${what} cannot be parsed: it has the control character ${JSON.stringify(control)}.\n` +
        `A backslash in a JSON string is written twice (\\\\). Or save it with: ${presetsCommand}`
    )
  }
  try {
    return splitWords(line)
  } catch (error) {
    throw new Error(`${what} cannot be parsed: ${toError(error).message}`, { cause: error })
  }
}
