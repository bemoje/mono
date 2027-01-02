import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getDeclaredOptions } from '@bemoje/cli/getDeclaredOptions'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { pickBy } from 'es-toolkit/object/pickBy'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * Moves `values` to the defaults of a command, and returns the changed content of the config. It is offered to apps,
 * which use it to upgrade a config.
 *
 * A default that the content already has wins. A value that is undefined is left out, and so is a value that equals the
 * default of an option that the command declares.
 */
export function withDefaultsOf(
  content: Record<string, unknown>,
  cmd: ICommand,
  /** The values, by the names of the options, such as `'dryRun'` for `--dry-run`. */
  values: Record<string, unknown>
): Record<string, unknown> {
  const { defaults = {} } = content
  if (!isPlainObject(defaults)) {
    return content
  }
  const moved = pickBy(values, (value, name) => {
    const option = getDeclaredOptions(cmd).find((declared) => {
      return declared.name === name
    })
    return value !== undefined && !(option && isEqual(value, option.defaultValue ?? valueWithoutDefault(option)))
  })
  const key = defaultsKeyOf(cmd)
  // only a section that is missing counts as empty. A section that is null is a
  // mistake, and stays as it is
  const { [key]: section = {} } = defaults as Record<string, unknown>
  const isMoved = Object.keys(moved).length && isPlainObject(section)
  return {
    ...content,
    defaults: isMoved ? { ...defaults, [key]: { ...moved, ...(section as object) } } : defaults,
  }
}
