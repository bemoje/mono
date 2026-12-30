import type { TagQuery } from './types/TagQuery'
import type * as example from '../examples/and.example'

/**
 * An argument of a query that selects what all of its arguments select: `{ and: [...] }`. For use inside a group
 * of alternatives: at the top of a query, several arguments already select what all of them select.
 *
 * @see {@link example}
 */
export function and<const Name extends string>(...query: TagQuery<Name>[]): { readonly and: TagQuery<Name>[] } {
  return { and: query }
}
