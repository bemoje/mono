import type { CompletionApp } from './CompletionApp'
import type { CompletionShell } from '../../../types/CompletionShell'
import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileBlock } from './ProfileBlock'

/** The block of an app in the profile of a shell. */
export function profileBlockOf({ names, formerName }: CompletionApp, shell: CompletionShell): ProfileBlock {
  const { profileLines } = COMPLETION_SETUPS[shell]
  const [name] = names
  // the one now, then those of before
  const commands = ['completion print', 'completion', ...(formerName === undefined ? [] : [formerName])]
  return {
    start: `# >>> ${name} completion >>>`,
    line: profileLines(name, `completion print ${shell}`)[0],
    end: `# <<< ${name} completion <<<`,
    looseLines: names.flatMap((word) => {
      return commands.flatMap((command) => {
        return profileLines(word, `${command} ${shell}`)
      })
    }),
  }
}
