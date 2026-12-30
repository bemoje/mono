import type { TagIndex } from './types/TagIndex'
import type { Tags } from './types/Tags'
import { tagTester } from './internal/tagTester'

/**
 * Tags each path once, with every tag of the set: the index that the questions about many paths are answered from.
 * Each path is taken once, in the order given.
 */
export function indexTags<Name extends string>(
  tags: Tags<Name>,
  /** With forward slashes, from the root the globs of the tags are from. */
  paths: Iterable<string>
): TagIndex<Name> {
  const unique = [...new Set(paths)]
  const byTag = new Map<Name, Set<string>>(
    tags.names.map((name) => {
      return [name, new Set()]
    })
  )
  const testerOf = tagTester(tags)
  for (const path of unique) {
    const has = testerOf(path)
    for (const name of tags.names) {
      if (has(name)) {
        byTag.get(name)!.add(path)
      }
    }
  }
  return { tags, paths: unique, byTag }
}
