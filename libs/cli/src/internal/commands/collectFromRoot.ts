import type { ICommand } from '../../types/ICommand'
import { commandsFromRoot } from './commandsFromRoot'

/**
 * Collects what applies to a command from the commands above it and from itself, such as middleware. `listOf` gives the
 * items of one command, and the items of the root come first.
 */
export function collectFromRoot<C extends ICommand, Item>(
  cmd: C,
  listOf: (command: C) => readonly Item[]
): Item[] {
  return commandsFromRoot(cmd).flatMap(listOf)
}
