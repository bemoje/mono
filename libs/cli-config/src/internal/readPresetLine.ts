import type { GivenOption } from '@bemoje/cli/GivenOption'
import { readPresetWords } from './readPresetWords'
import { splitWords } from '../splitWords'
import { toError } from '@bemoje/fn/toError'

// JSON makes one of a backslash that is written once: \b, \n
const CONTROL_CHARACTER = /\p{Cc}/u

/** Reads the line of a preset, which the message calls `preset`. Throws for one that cannot be read. */
export function readPresetLine(
  preset: string,
  line: string,
  settings: Parameters<typeof readPresetWords>[2] & {
    /** how the user calls the command of the presets */
    command: string
  },
  names: readonly string[]
): GivenOption[] {
  return readPresetWords(preset, wordsOf(preset, line, settings.command), settings, names)
}

function wordsOf(preset: string, line: string, command: string): string[] {
  const control = CONTROL_CHARACTER.exec(line)?.[0]
  if (control) {
    throw new Error(
      `${preset} cannot be read: it has the control character ${JSON.stringify(control)}.\n` +
        `A backslash in a JSON string is written twice (\\\\). Or save it with: ${command}`
    )
  }
  try {
    return splitWords(line)
  } catch (error) {
    throw new Error(`${preset} cannot be read: ${toError(error).message}`, { cause: error })
  }
}
