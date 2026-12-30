import { Presets } from '../search/Presets'
import { configFile } from '../../config'
import { createSearchCommand } from '../search/createSearchCommand'
import { optionWordsOf } from '../search/prompt/optionWordsOf'

/**
 * The words of the preset of a command line of a search. A preset has no preset in it: what that one says is written
 * in its place, as it is searched. Nor does it save itself each time it is used.
 */
export function presetWordsOf(commandLine: readonly string[]): string[] {
  const { options } = createSearchCommand()
  const presets = new Presets(configFile.load().presets, options)
  const { action = [], ...search } = presets.optionsOf(commandLine)
  const otherActions = action.filter((name) => {
    return name !== 'savePreset'
  })
  return optionWordsOf(options, otherActions.length ? { ...search, action: otherActions } : search)
}
