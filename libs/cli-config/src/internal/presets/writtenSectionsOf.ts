import type { PresetSections } from './PresetSections'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { mapValues } from 'es-toolkit/object/mapValues'
import { pickBy } from 'es-toolkit/object/pickBy'

/**
 * The parts of the presets as they are written, also those with a mistake: a line that is no text is empty, and its
 * name stays. What is no part is left out.
 */
export function writtenSectionsOf(written: unknown): PresetSections {
  const sections = isPlainObject(written) ? pickBy(written as Record<string, unknown>, isPlainObject) : {}
  return mapValues(sections as Record<string, Record<string, unknown>>, (section) => {
    return mapValues(section, (line) => {
      return typeof line === 'string' ? line : ''
    })
  })
}
