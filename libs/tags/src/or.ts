import type { TagQuery } from './types/TagQuery'
import type * as example from '../examples/or.example'

/**
 * An argument of a query that selects what any of its arguments selects: `{ or: [...] }`, which can be written as
 * such too, so a config file can do without an import.
 *
 * @see {@link example}
 */
export function or<const Name extends string>(...query: TagQuery<Name>[]): { readonly or: TagQuery<Name>[] } {
  return { or: query }
}
