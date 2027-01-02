import type { ICommand } from '../../types/ICommand'
import { commandsFromRoot } from './commandsFromRoot'

/** What applies to a command from the root down: what `listOf` gives of each of them, the root's first. */
export function collectFromRoot<C extends ICommand, Item>(
  cmd: C,
  listOf: (command: C) => readonly Item[]
): Item[] {
  return commandsFromRoot(cmd).flatMap(listOf)
}
