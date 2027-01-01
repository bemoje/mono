import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Presets } from '../Presets'
import { savedLineOf } from './savedLineOf'

/**
 * Saves the options as what every run starts from, or empties it without any, and says so. Throws for options that
 * cannot be read with what they name: the rest of the config is not checked.
 */
export function writeDefaultPreset(presets: Presets, given: readonly GivenOption[], logger: ConsoleLike): void {
  presets.settings.assertSavable?.(given)
  const line = savedLineOf(given)
  presets.expand([], { ...presets.configFile.load(), defaultPreset: line })
  presets.configFile.update((config) => {
    return { ...config, defaultPreset: line }
  })
  logger.log(line ? `Saved the defaultPreset: ${line}` : 'Cleared the defaultPreset.')
}
