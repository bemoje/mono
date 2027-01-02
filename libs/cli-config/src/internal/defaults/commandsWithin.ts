import type { ICommand } from '@bemoje/cli/ICommand'

/** Lists a command and every command below it, depth first. */
export function commandsWithin(cmd: ICommand): ICommand[] {
  return [cmd, ...Object.values(cmd.commands).flatMap(commandsWithin)]
}
