import type { TagIndex } from './types/TagIndex'
import { isSubsetOf } from './isSubsetOf'

/**
 * Whether every path of the index that has one tag has the other too: in this index, the one implies the other
 * (`'test'` and `'ts'`). A tag with no path is a subset of every tag.
 */
export function isTagSubset<Name extends string>(
  index: TagIndex<Name>,
  tag: NoInfer<Name>,
  of: NoInfer<Name>
): boolean {
  return isSubsetOf(index.byTag.get(tag) ?? [], index.byTag.get(of) ?? [])
}
