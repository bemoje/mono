import type { TagIndex } from './types/TagIndex'
import type { TagQuery } from './types/TagQuery'
import { queryMatches } from './internal/queryMatches'
import type * as example from '../examples/filesTagged.example'

/**
 * The paths of the index that a query selects, in the order of the index: those that have every argument's tag,
 * without those of a `!name`, with `{ or: [...] }` and `{ and: [...] }` for any and all. No argument selects every
 * path.
 *
 * @see {@link example}
 */
export function filesTagged<Name extends string>(
  index: TagIndex<Name>,
  ...query: TagQuery<NoInfer<Name>>[]
): string[] {
  const { byTag } = index
  return index.paths.filter((path) => {
    return queryMatches(query, (name) => {
      return byTag.get(name as Name)?.has(path) ?? false
    })
  })
}
