import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { KeptPresets } from './KeptPresets'
import { PRESET_NAME_PATTERN } from './PRESET_NAME_PATTERN'
import { namesOptionOf } from './namesOptionOf'
import { presetsOf } from '../presetsOf'
import { savedLineOf } from './savedLineOf'

/**
 * Saves the options as the preset of the name, in place of one of that name, and says so. Throws for a name that a
 * preset cannot have, and for options that cannot be read with what they name: the rest of the config is not checked,
 * so that a preset that cannot be read can be replaced.
 */
export function writePreset(
  { command, file, assertSavable }: KeptPresets,
  name: string,
  given: readonly GivenOption[],
  logger: ConsoleLike
): void {
  if (!new RegExp(PRESET_NAME_PATTERN).test(name)) {
    throw new Error(
      `The name of a preset has no whitespace, does not start with - and is not __proto__: ${JSON.stringify(name)}`
    )
  }
  assertSavable?.(given)
  const line = savedLineOf(given)
  const saved = { ...file().loadOrDefaults().presets, [name]: line }
  const naming = { option: namesOptionOf([]), rawName: '--presets', isNegated: false, values: [name] }
  presetsOf(command, saved).expand([naming])
  file().update((config) => {
    return { ...config, presets: { ...config.presets, [name]: line } }
  })
  logger.log(`Saved the preset ${name}: ${line}`)
}
