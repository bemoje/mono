import type { ICommand } from './types/ICommand'

/**
 * Returns command and all ancestor commands in hierarchy
 */
export function getCommandAndAncestors<C extends ICommand>(cmd: C): [C, ...ICommand[]] {
  const commands: [C, ...ICommand[]] = [cmd]
  for (let parent = cmd.parent; parent; parent = parent.parent) {
    commands.push(parent)
  }
  return commands
}
