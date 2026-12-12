import type { TagIndex } from './types/TagIndex'

/**
 * The tags of a path, in the order of the set's names. Empty for a path that has none, and for one that is not in the
 * index.
 */
export function tagsOf<Name extends string>(index: TagIndex<Name>, path: string): Name[] {
  return index.tags.names.filter((name) => {
    return index.byTag.get(name)?.has(path)
  })
}
