import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'

/**
 * The content of a config with its presets under the command, where they are one list by name: none of them is a part
 * of a command, which is an object. Any other content is as it is.
 */
export function withPresetsOf(content: unknown, cmd: ICommand): unknown {
  if (!isPlainObject(content)) {
    return content
  }
  const { presets } = content as { presets?: unknown }
  const isOneList =
    isPlainObject(presets) &&
    Object.keys(presets).length > 0 &&
    !Object.values(presets as object).some(isPlainObject)
  return isOneList ? { ...(content as object), presets: { [defaultsKeyOf(cmd)]: presets } } : content
}
