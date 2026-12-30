import { PRESET_NAME_PATTERN } from '../../config'
import { configFile } from '../../config'
import { Presets } from '../search/Presets'
import { getSearchOptions } from '../search/getSearchOptions'
import { joinWords } from '../../util/joinWords'

/**
 * Saves the words as the preset of the name, in place of one of that name, and says so. Throws for a name or words
 * that the config would refuse.
 */
export function setPreset(name: string, words: readonly string[]): void {
  if (!new RegExp(PRESET_NAME_PATTERN).test(name)) {
    throw new Error(`${name} cannot name a preset: a name has no whitespace, and does not start with + or -.`)
  }
  const line = joinWords(words)
  new Presets({ [name]: line }, getSearchOptions()).assertValid()
  configFile.update((config) => {
    return { ...config, presets: { ...config.presets, [name]: line } }
  })
  console.log(`Saved the preset ${name}: ${line}`)
}
