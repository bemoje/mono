import type { ConfigMistake } from '../../types/ConfigMistake'
import type { DefaultValues } from '../defaults/DefaultValues'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { omitBy } from 'es-toolkit/object/omitBy'
import { pickBy } from 'es-toolkit/object/pickBy'

/**
 * Gives the content of a config without what has a mistake, so that the rest can still be used. In the defaults, each
 * section with a mistake is left out, and each section of a command that does not exist. Any other setting with a
 * mistake is left out whole.
 *
 * `commands` is undefined for an app without defaults in its config. The defaults in the content then stay as they are.
 */
export function soundContentOf(
  content: unknown,
  mistakes: readonly ConfigMistake[],
  commands: ReadonlyMap<string, unknown> | undefined
): { defaults?: DefaultValues } {
  if (!isPlainObject(content)) {
    return {}
  }
  const settings = content as Record<string, unknown>
  const sound = omitBy(settings, (_value, name) => {
    return (
      name !== 'defaults' &&
      mistakes.some(({ place }) => {
        return place[0] === name
      })
    )
  })
  if (!commands) {
    return sound
  }
  const { defaults } = settings
  const sections = isPlainObject(defaults) ? (defaults as DefaultValues) : {}
  const soundSections = pickBy(sections, (_section, key) => {
    return (
      commands.has(key) &&
      !mistakes.some(({ place }) => {
        return place[0] === 'defaults' && place[1] === key
      })
    )
  })
  return { ...sound, defaults: soundSections as DefaultValues }
}
