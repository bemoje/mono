import type { TagDefinition } from './types/TagDefinition'

/**
 * A definition of a tag as one line to read: its globs as written, then the names of other tags, each list after
 * its key (`'any'`, `'all'`, `'not'`). What the tag means in words is left out.
 */
export function formatTagDefinition(definition: TagDefinition): string {
  const isLong = typeof definition === 'object' && !Array.isArray(definition)
  const long = (isLong ? definition : { files: definition }) as Exclude<TagDefinition, string | readonly string[]>
  const names = (['any', 'all', 'not'] as const).flatMap((key) => {
    return long[key]?.length ? [`${key}: ${long[key].join(' ')}`] : []
  })
  return [...[long.files ?? []].flat(), ...names].join(' ')
}
