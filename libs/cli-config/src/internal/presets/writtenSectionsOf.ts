import type { PresetSections } from './PresetSections'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { mapValues } from 'es-toolkit/object/mapValues'
import { pickBy } from 'es-toolkit/object/pickBy'

/**
 * Gives the presets of a config that may have mistakes, in the form of a config without them. A line that is not text
 * becomes an empty line, so that its name still counts as a preset. A section that is not an object is left out.
 */
export function writtenSectionsOf(written: unknown): PresetSections {
  const sections = isPlainObject(written) ? pickBy(written as Record<string, unknown>, isPlainObject) : {}
  return mapValues(sections as Record<string, Record<string, unknown>>, (section) => {
    return mapValues(section, (line) => {
      return typeof line === 'string' ? line : ''
    })
  })
}
