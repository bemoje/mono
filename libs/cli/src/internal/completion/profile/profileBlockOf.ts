import type { CompletionApp } from './CompletionApp'
import type { CompletionShell } from '../../../types/CompletionShell'
import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileBlock } from './ProfileBlock'

/** The block of an app in the profile of a shell. */
export function profileBlockOf({ names, formerName }: CompletionApp, shell: CompletionShell): ProfileBlock {
  const { profileLines, spans, unfinished } = COMPLETION_SETUPS[shell]
  const [name] = names
  // it would end the comment, and the rest of the name be run
  if (/\p{Cc}/u.test(name)) {
    throw new Error(`A profile cannot hold the name ${JSON.stringify(name)}, which has a control character.`)
  }
  // the one now, then those of before
  const commands = ['completion print', 'completion', ...(formerName === undefined ? [] : [formerName])]
  const end = `# <<< ${name} completion <<<`
  return {
    start: `# >>> ${name} completion >>>`,
    line: profileLines(name, `completion print ${shell}`)[0],
    end,
    endAfterAdded: `${end} `,
    looseLines: names.flatMap((program) => {
      return commands.flatMap((command) => {
        return profileLines(program, `${command} ${shell}`)
      })
    }),
    syntax: { spans, unfinished },
  }
}
