import type { ConfigMistake } from '../../types/ConfigMistake'
import type { DefaultValues } from '../defaults/DefaultValues'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { omitBy } from 'es-toolkit/object/omitBy'
import { pickBy } from 'es-toolkit/object/pickBy'

/**
 * The content without what has a mistake: the settings that have one, and of the defaults the parts of commands that
 * have one, and of those that there are not. Without `commands` the config sets no defaults, and those stay.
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
