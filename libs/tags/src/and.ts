import type { TagQuery } from './types/TagQuery'

/**
 * An argument of a query that selects what all of its arguments select: `{ and: [...] }`. For use inside `or`: at the
 * top of a query, several arguments already select what all of them select.
 *
 * @example
 * ```ts
 * filesTagged(index, or(and('lib', 'source'), 'config'))
 * ```
 */
export function and<const Name extends string>(...query: TagQuery<Name>[]): { readonly and: TagQuery<Name>[] } {
  return { and: query }
}
