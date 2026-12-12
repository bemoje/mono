import type { TagIndex } from './types/TagIndex'
import { filesByTag } from './filesByTag'

/** The number of paths of each tag, every tag of the set a key. With `paths`, of only those of them in the index. */
export function countFilesByTag<Name extends string>(
  index: TagIndex<Name>,
  paths?: Iterable<string>
): Record<Name, number> {
  return Object.fromEntries(
    Object.entries<string[]>(filesByTag(index, paths)).map(([name, files]) => {
      return [name, files.length]
    })
  ) as Record<Name, number>
}
