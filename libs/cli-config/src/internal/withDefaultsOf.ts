import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { pickBy } from 'es-toolkit/object/pickBy'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * The content of a config with the values as defaults of the options of the command. A value that is undefined or the
 * default of the app is left out, and one that the content has already wins.
 */
export function withDefaultsOf(
  content: Record<string, unknown>,
  cmd: ICommand,
  /** by the names of the options */
  values: Record<string, unknown>,
  /** the default of the app, of each option whose default the config replaced */
  replacedDefaults: ReadonlyMap<Option, Option['defaultValue']>
): Record<string, unknown> {
  const { defaults = {} } = content
  if (!isPlainObject(defaults)) {
    return content
  }
  const moved = pickBy(values, (value, name) => {
    const option = cmd.options.find((own) => {
      return own.name === name
    })
    return value !== undefined && !(option && isEqual(value, defaultOfApp(option, replacedDefaults)))
  })
  const key = defaultsKeyOf(cmd)
  // only a part that is not there is an empty one: a null is as written
  const { [key]: own = {} } = defaults as Record<string, unknown>
  const isMoved = Object.keys(moved).length && isPlainObject(own)
  return { ...content, defaults: isMoved ? { ...defaults, [key]: { ...moved, ...(own as object) } } : defaults }
}

// also after the config has set another
function defaultOfApp(option: Option, replacedDefaults: ReadonlyMap<Option, Option['defaultValue']>): unknown {
  const defaultValue = replacedDefaults.has(option) ? replacedDefaults.get(option) : option.defaultValue
  return defaultValue ?? valueWithoutDefault(option)
}
