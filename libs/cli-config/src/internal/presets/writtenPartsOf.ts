import type { PresetParts } from './PresetParts'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { mapValues } from 'es-toolkit/object/mapValues'
import { pickBy } from 'es-toolkit/object/pickBy'

/**
 * The parts of the presets as they are written, also those with a mistake: a line that is no text is empty, and its
 * name stays. What is no part is left out.
 */
export function writtenPartsOf(written: unknown): PresetParts {
  const parts = isPlainObject(written) ? pickBy(written as Record<string, unknown>, isPlainObject) : {}
  return mapValues(parts as Record<string, Record<string, unknown>>, (part) => {
    return mapValues(part, (line) => {
      return typeof line === 'string' ? line : ''
    })
  })
}
