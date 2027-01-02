import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithin } from '../defaults/commandsWithin'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'

/**
 * Moves presets that are saved as one list to the command `cmd`, and returns the changed content of the config. It is
 * offered to apps, which use it to upgrade a config.
 *
 * Any other content is returned as it is. A list with a mistake in it is moved too.
 */
export function withPresetsOf(content: unknown, cmd: ICommand): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const { presets } = content as { presets?: unknown }
  return isPlainObject(presets) && isOneList(presets as Record<string, unknown>, cmd)
    ? { ...(content as object), presets: { [defaultsKeyOf(cmd)]: presets } }
    : content
}

// in a config that has presets by command, the key of a command leads to an
// object. In one list, each name leads to a line. A preset may have the name of
// the root, so that key counts only when it leads to an object
function isOneList(presets: Readonly<Record<string, unknown>>, cmd: ICommand): boolean {
  const root = getCommandAndAncestors(cmd).at(-1)!
  const keys = new Set(commandsWithin(root).map(defaultsKeyOf))
  const entries = Object.entries(presets)
  const hasSection = entries.some(([key, value]) => {
    return keys.has(key) && (key !== defaultsKeyOf(root) || isPlainObject(value))
  })
  const hasLine = entries.some(([, value]) => {
    return !isPlainObject(value)
  })
  return hasLine && !hasSection
}
