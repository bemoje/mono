import type { TagIndex } from './types/TagIndex'

/**
 * The paths of the index that have no tag, in its order: what the tags do not explain. A tag that every path has
 * (a fact such as being in git) explains nothing: name it in `ignore`, and a path that has only such tags is untagged.
 */
export function untaggedFiles<Name extends string>(
  index: TagIndex<Name>,
  ignore: readonly NoInfer<Name>[] = []
): string[] {
  const counted = index.tags.names.filter((name) => {
    return !ignore.includes(name)
  })
  return index.paths.filter((path) => {
    return !counted.some((name) => {
      return index.byTag.get(name)?.has(path)
    })
  })
}
