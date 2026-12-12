import type { TagIndex } from './types/TagIndex'

/**
 * The paths of each tag, in the order of the index, every tag of the set a key (one with no path has an empty list):
 * the paths grouped by tag, a path under each tag it has. With `paths`, only those of them that are in the index.
 */
export function filesByTag<Name extends string>(
  index: TagIndex<Name>,
  paths?: Iterable<string>
): Record<Name, string[]> {
  const among = paths ? new Set(paths) : undefined
  const listed = among
    ? index.paths.filter((path) => {
        return among.has(path)
      })
    : index.paths
  return Object.fromEntries(
    index.tags.names.map((name) => {
      return [
        name,
        listed.filter((path) => {
          return index.byTag.get(name)?.has(path)
        }),
      ]
    })
  ) as Record<Name, string[]>
}
