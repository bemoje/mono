import type { TagDefinition } from './types/TagDefinition'

/**
 * A definition of a tag as one line to read (`TagDefinition`): its globs as written, and `any`, `all` and `not` by name.
 * `what` is left out.
 *
 * @example
 * ```ts
 * formatTagDefinition({ files: ['src/**', '!**\/*.d.ts'], not: ['test'], what: 'code' }) // 'src/** !**\/*.d.ts not: test'
 * ```
 */
export function formatTagDefinition(definition: TagDefinition): string {
  const isLong = typeof definition === 'object' && !Array.isArray(definition)
  const long = (isLong ? definition : { files: definition }) as Exclude<TagDefinition, string | readonly string[]>
  const names = (['any', 'all', 'not'] as const).flatMap((key) => {
    return long[key]?.length ? [`${key}: ${long[key].join(' ')}`] : []
  })
  return [...[long.files ?? []].flat(), ...names].join(' ')
}
