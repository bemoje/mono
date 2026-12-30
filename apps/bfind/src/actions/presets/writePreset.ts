import { Presets } from '../search/Presets'
import { configFile } from '../../config'
import { createSearchCommand } from '../search/createSearchCommand'
import { joinWords } from '../../util/joinWords'
import { presetNameProblem } from './presetNameProblem'

/**
 * Writes the words to the config as the preset of the name, in place of one of that name, and says so. Throws for a
 * name or words that the config would refuse.
 */
export function writePreset(name: string, words: readonly string[]): void {
  const problem = presetNameProblem(name)
  if (problem) {
    throw new Error(problem)
  }
  const line = joinWords(words)
  new Presets({ [name]: line }, createSearchCommand().options).assertValid()
  configFile.update((config) => {
    return { ...config, presets: { ...config.presets, [name]: line } }
  })
  console.log(`Saved the preset ${name}: ${line}`)
}
