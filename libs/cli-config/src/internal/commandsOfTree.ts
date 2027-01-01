import type { ICommand } from '@bemoje/cli/ICommand'

/** The command and every command below it. */
export function commandsOfTree(cmd: ICommand): ICommand[] {
  return [cmd, ...Object.values(cmd.commands).flatMap(commandsOfTree)]
}
