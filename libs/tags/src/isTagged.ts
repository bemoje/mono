import type { TagQuery } from './types/TagQuery'
import type { Tags } from './types/Tags'
import { queryMatches } from './internal/queryMatches'
import { tagTester } from './internal/tagTester'

/**
 * Whether one path is selected by a query, asked of the tags without an index: for a single path, where an index of
 * every path is not at hand (`indexTags` for many).
 *
 * @example
 * ```ts
 * isTagged(tags, 'apps/playground/package.json', 'playground') // true
 * ```
 */
export function isTagged<Name extends string>(
  tags: Tags<Name>,
  path: string,
  ...query: TagQuery<NoInfer<Name>>[]
): boolean {
  return queryMatches(query, tagTester(tags)(path))
}
