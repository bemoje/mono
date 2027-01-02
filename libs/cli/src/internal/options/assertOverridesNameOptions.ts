import type { AnyCommand } from '../commands/AnyCommand'
import { commandsWithin } from '../commands/commandsWithin'
import { getCommandOptions } from '../../getCommandOptions'
import { namesFromRoot } from '../commands/namesFromRoot'

/**
 * Checks that each override of a command, and of every command below it, names an option that the command has.
 *
 * @throws When an override names an option that is not there, or a built-in one.
 */
export function assertOverridesNameOptions(cmd: AnyCommand): void {
  for (const command of commandsWithin(cmd)) {
    for (const { name } of command.optionOverrides) {
      // only the name in camel case counts: an override that names a flag
      // changes nothing
      const option = getCommandOptions(command).find((candidate) => {
        return candidate.name === name
      })
      if (!option || option.builtin) {
        const why = option ? 'it is built in' : 'it has no such option'
        throw new Error(`Cannot override the option "${name}" of "${namesFromRoot(command).join(' ')}": ${why}.`)
      }
    }
  }
}
