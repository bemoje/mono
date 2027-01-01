import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { configOf } from './internal/configOf'
import { defaultsKeyOf } from './defaultsKeyOf'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { pickBy } from 'es-toolkit/object/pickBy'
import { valueWithoutDefault } from './internal/valueWithoutDefault'

/**
 * The content of a config with the values as defaults of the options of the command, as a setting of an earlier shape
 * is moved to the option that took its place. A value that is undefined or the default of the app is left out, and one
 * that the content has already wins. A wrong value is moved as it is, and defaults that are no object are left: the
 * check of the config tells of both.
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
    const option = cmd.options.find((own) => {
      return own.name === name
    })
    return value !== undefined && !(option && isEqual(value, defaultOfApp(option, cmd)))
  })
  const key = defaultsKeyOf(cmd)
  const own = (defaults as Record<string, unknown>)[key] ?? {}
  const isMoved = Object.keys(moved).length && isPlainObject(own)
  return { ...content, defaults: isMoved ? { ...defaults, [key]: { ...moved, ...(own as object) } } : defaults }
}

// also after the config has set another
function defaultOfApp(option: Option, cmd: ICommand): unknown {
  const replaced = configOf(cmd)?.replacedDefaults
  const defaultValue = replaced?.has(option) ? replaced.get(option) : option.defaultValue
  return defaultValue ?? valueWithoutDefault(option)
}
