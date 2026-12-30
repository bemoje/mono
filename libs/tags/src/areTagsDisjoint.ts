import type { TagIndex } from './types/TagIndex'
import { areDisjoint } from './areDisjoint'

/** Whether no path of the index has both tags: in this index, the one rules the other out (`'lib'` and `'app'`). */
export function areTagsDisjoint<Name extends string>(
  index: TagIndex<Name>,
  a: NoInfer<Name>,
  b: NoInfer<Name>
): boolean {
  return areDisjoint(index.byTag.get(a) ?? [], index.byTag.get(b) ?? [])
}
