import { isCancel } from '@clack/prompts'
import { presetNameProblem } from './presetNameProblem'
import { presetWordsOf } from './presetWordsOf'
import { text } from '@clack/prompts'
import { writePreset } from './writePreset'

/**
 * Asks a name and saves the search of the command line as the preset of it. Nothing when the user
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
