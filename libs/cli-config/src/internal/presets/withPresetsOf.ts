import type { ICommand } from '@bemoje/cli/ICommand'
import { commandsWithin } from '../defaults/commandsWithin'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'

/**
 * The content of a config with its presets under the command, where they are one list by name, also one with a mistake
 * in it. Any other content is as it is.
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

// a part of a command is an object, and has the key of one. A preset may be
// named as the root, and no other key of a command is a name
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
