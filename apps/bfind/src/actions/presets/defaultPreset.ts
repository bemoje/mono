import { Presets } from '../search/Presets'
import { checkedPresetWords } from './checkedPresetWords'
import { configFile } from '../../config'
import { createSearchCommand } from '../search/createSearchCommand'
import { joinWords } from '../../util/joinWords'
import { loadConfig } from '../../loadConfig'

/**
 * Sets what every search starts from, as the config has it, to the words of a command line of a search, or empties
 * it with `clear`. Without either, prints it. Throws for words that a preset cannot have, and for words with `clear`.
 */
export function defaultPreset(words: string[], { clear }: { clear?: boolean } = {}): void {
  if (clear && words.length) {
    throw new Error('--clear empties the defaultPreset: it takes no words.')
  }
  if (clear) {
    writeDefaultPreset('')
    console.log('Cleared the defaultPreset.')
  } else if (words.length) {
    const line = joinWords(checkedPresetWords(words))
    writeDefaultPreset(line)
    console.log(`Saved the defaultPreset: ${line}`)
  } else {
    console.log(
      loadConfig().defaultPreset || 'There is no defaultPreset. Set one with: bfind presets default <words...>'
    )
  }
}

// The config is not checked first, so that one that cannot be read can be replaced
function writeDefaultPreset(line: string): void {
  new Presets({}, createSearchCommand().options, line).assertValid()
  configFile.update((config) => {
    return { ...config, defaultPreset: line }
  })
}
