import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getOwnOptions } from '@bemoje/cli/getOwnOptions'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { pickBy } from 'es-toolkit/object/pickBy'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * The content of a config with the values as defaults of the options of the command. A value that is undefined is left
 * out, as is the default of the app of an option that the command declares, and one that the content has already wins.
 */
export function withDefaultsOf(
  content: Record<string, unknown>,
  cmd: ICommand,
  /** by the names of the options */
  values: Record<string, unknown>
): Record<string, unknown> {
  const { defaults = {} } = content
  if (!isPlainObject(defaults)) {
    return content
  }
  const moved = pickBy(values, (value, name) => {
    const option = getOwnOptions(cmd).find((own) => {
      return own.name === name
    })
    return value !== undefined && !(option && isEqual(value, option.defaultValue ?? valueWithoutDefault(option)))
  })
  const key = defaultsKeyOf(cmd)
  // only a part that is not there is an empty one: a null is as written
  const { [key]: own = {} } = defaults as Record<string, unknown>
  const isMoved = Object.keys(moved).length && isPlainObject(own)
  return { ...content, defaults: isMoved ? { ...defaults, [key]: { ...moved, ...(own as object) } } : defaults }
}
