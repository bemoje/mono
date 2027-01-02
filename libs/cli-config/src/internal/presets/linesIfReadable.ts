import type { CommandPresets } from '../../types/CommandPresets'
import { assertConfigFailure } from '../file/assertConfigFailure'

/** The lines of the presets, none of a config that cannot be read. */
export function linesIfReadable(presets: CommandPresets): Readonly<Record<string, string>> | undefined {
  try {
    return presets.lines
  } catch (error) {
    assertConfigFailure(error)
    return undefined
  }
}
