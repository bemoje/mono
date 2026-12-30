import { Presets } from '../search/Presets'
import { configFile } from '../../config'
import { createSearchCommand } from '../search/createSearchCommand'
import { isCancel } from '@clack/prompts'
import { optionWordsOf } from '../search/prompt/optionWordsOf'
import { presetNameProblem } from './presetNameProblem'
import { text } from '@clack/prompts'
import { writePreset } from './writePreset'

/**
 * Asks a name and saves the search of the command line of `bfind files` as the preset of it. Nothing when the user
 * cancels.
 */
export async function savePreset(commandLine: readonly string[]): Promise<void> {
  const name = await text({
    message: 'Save the search as the preset named',
    validate: (typed = '') => {
      return presetNameProblem(typed)
    },
  })
  if (!isCancel(name)) {
    writePreset(name, presetWordsOf(commandLine))
  }
}

// A preset has no preset in it: what that one says is written in its place, as
// it is searched. Nor does it save itself each time it is used
function presetWordsOf(commandLine: readonly string[]): string[] {
  const { options } = createSearchCommand()
  const presets = new Presets(configFile.load().presets, options)
  const { action = [], ...search } = presets.optionsOf(commandLine)
  const otherActions = action.filter((name) => {
    return name !== 'savePreset'
  })
  return optionWordsOf(options, otherActions.length ? { ...search, action: otherActions } : search)
}
