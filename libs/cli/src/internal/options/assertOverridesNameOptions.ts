import type { AnyCommand } from '../commands/AnyCommand'
import { commandsWithin } from '../commands/commandsWithin'
import { getCommandOptions } from '../../getCommandOptions'
import { namesFromRoot } from '../commands/namesFromRoot'

/** Throws for an override, of the command or of one below it, that names no option of the user that it has. */
export function assertOverridesNameOptions(cmd: AnyCommand): void {
  for (const command of commandsWithin(cmd)) {
    for (const { name } of command.optionOverrides) {
      // by its name alone: an override that says a flag changes nothing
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
