import type { ICommand } from '@bemoje/cli/ICommand'

/** The command and every command below it. */
export function commandsWithin(cmd: ICommand): ICommand[] {
  return [cmd, ...Object.values(cmd.commands).flatMap(commandsWithin)]
}
