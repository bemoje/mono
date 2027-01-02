import type { CompletionApp } from './CompletionApp'
import type { CompletionShell } from '../../../types/CompletionShell'
import { COMPLETION_SETUPS } from '../COMPLETION_SETUPS'
import type { ProfileBlock } from './ProfileBlock'

/**
 * Creates the lines that complete an app in the profile of a shell.
 *
 * @throws When the name of the app has a control character.
 */
export function profileBlockOf({ names, formerName }: CompletionApp, shell: CompletionShell): ProfileBlock {
  const { profileLines, spans, unfinished } = COMPLETION_SETUPS[shell]
  const [name] = names
  // a line end would end the comment, and the shell would run the rest of the
  // name
  if (/\p{Cc}/u.test(name)) {
    throw new Error(`A profile cannot hold the name ${JSON.stringify(name)}, which has a control character.`)
  }
  // the command of this version comes first, and then those of earlier ones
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
