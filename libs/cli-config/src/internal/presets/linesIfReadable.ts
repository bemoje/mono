import type { CommandPresets } from '../../types/CommandPresets'
import { assertConfigFailure } from '../file/assertConfigFailure'

/**
 * Gives the lines of the presets of a command. It is undefined when the config cannot be read or has a mistake in them.
 *
 * @throws When the error is not about the config, which is a bug.
 */
export function linesIfReadable(presets: CommandPresets): Readonly<Record<string, string>> | undefined {
  try {
    return presets.lines
  } catch (error) {
    assertConfigFailure(error)
    return undefined
  }
}
