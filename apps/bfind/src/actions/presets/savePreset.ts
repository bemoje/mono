import { Presets } from '../search/Presets'
import { configFile } from '../../config'
import { createSearchCommand } from '../search/createSearchCommand'
import { isCancel } from '@clack/prompts'
import { optionWordsOf } from '../search/prompt/optionWordsOf'
import { parseSearchInput } from '../search/prompt/parseSearchInput'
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

// A preset has no preset in it: its words are written in its place, after the
// others, as they are searched. Nor does it save itself each time it is used
function presetWordsOf(commandLine: readonly string[]): string[] {
  const { options } = createSearchCommand()
  const presets = new Presets(configFile.load().presets, options)
  const typed = presets.splitTyped(commandLine)
  const { action = [], ...search } = parseSearchInput(options, [
    ...typed.others,
    ...presets.wordsOf(typed.presets),
  ])
  const otherActions = action.filter((name) => {
    return name !== 'savePreset'
  })
  return optionWordsOf(options, otherActions.length ? { ...search, action: otherActions } : search)
}
