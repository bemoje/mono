import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsByLines } from './PresetsByLines'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { presetOptionsOf } from './presetOptionsOf'
import { readPresetWords } from './readPresetWords'
import { splitWords } from '../../splitWords'
import { toError } from '@bemoje/fn/toError'

// JSON makes one of a backslash that is written once: \b, \n
const CONTROL_CHARACTER = /\p{Cc}/u

/** The options and arguments of a line of a preset as it is written, names of presets kept. Errors begin with `what`. */
export function readLineOfPreset(
  { command, hintFor, lines }: PresetsByLines,
  what: string,
  line: string
): ParsedInput {
  const settings = {
    command,
    options: presetOptionsOf(command),
    hintFor: (word: string) => {
      return hintFor?.(word, command)
    },
  }
  return readPresetWords(what, wordsOf(what, line, command), settings, Object.keys(lines))
}

function wordsOf(what: string, line: string, command: ICommand): string[] {
  const control = CONTROL_CHARACTER.exec(line)?.[0]
  if (control) {
    // with the name of the root
    const presetsCommand = `${getCommandAndAncestors(command).at(-1)!.name} presets`
    throw new Error(
      `${what} cannot be read: it has the control character ${JSON.stringify(control)}.\n` +
        `A backslash in a JSON string is written twice (\\\\). Or save it with: ${presetsCommand}`
    )
  }
  try {
    return splitWords(line)
  } catch (error) {
    throw new Error(`${what} cannot be read: ${toError(error).message}`, { cause: error })
  }
}
