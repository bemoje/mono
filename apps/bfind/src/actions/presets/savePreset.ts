import { isCancel } from '@clack/prompts'
import { text } from '@clack/prompts'
import type { Option } from '@bemoje/cli/Option'
import { PRESET_NAME_PATTERN } from '../../config'
import { configFile } from '../../config'
import { Presets } from '../search/Presets'
import { getSearchOptions } from '../search/getSearchOptions'
import { setPreset } from './setPreset'
import { splitAtOptions } from '../search/prompt/splitAtOptions'

/**
 * Asks a name and saves the search of the command line of `bfind files` as the preset of it. Nothing when the user
 * cancels.
 */
export async function savePreset(commandLine: readonly string[]): Promise<void> {
  const name = await text({
    message: 'Save the search as the preset named',
    validate: (typed) => {
      return new RegExp(PRESET_NAME_PATTERN).test(typed ?? '')
        ? undefined
        : 'A name has no whitespace, and does not start with + or -.'
    },
  })
  if (!isCancel(name)) {
    setPreset(name, presetWordsOf(commandLine))
  }
}

// A preset has no preset in it: its words are written in its place, after the
// others, as they are searched. Nor does it save itself each time it is used
function presetWordsOf(commandLine: readonly string[]): string[] {
  const options = getSearchOptions()
  const presets = new Presets(configFile.load().presets, options)
  const { presets: typedPresets, others } = presets.splitTyped(commandLine)
  return withoutSaving(options, [...others, ...presets.wordsOf(typedPresets)])
}

function withoutSaving(options: Option[], words: string[]): string[] {
  return splitAtOptions(options, words).flatMap(({ option, word, following }) => {
    if (option?.name !== 'action') {
      return option ? [word, ...following] : following
    }
    const actions = following.filter((action) => {
      return action !== 'savePreset'
    })
    return actions.length ? [word, ...actions] : []
  })
}
