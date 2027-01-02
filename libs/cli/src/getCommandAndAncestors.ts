import type { ICommand } from './types/ICommand'

/** List a command and the commands above it, the command itself first and the root last. */
export function getCommandAndAncestors<C extends ICommand>(cmd: C): [C, ...ICommand[]] {
  const commands: [C, ...ICommand[]] = [cmd]
  for (let parent = cmd.parent; parent; parent = parent.parent) {
    commands.push(parent)
  }
  return commands
}
