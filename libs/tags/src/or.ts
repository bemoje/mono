import type { TagQuery } from './types/TagQuery'

/**
 * An argument of a query that selects what any of its arguments selects: `{ or: [...] }`, which can be written as
 * such too (a repo.config.ts that imports nothing).
 *
 * @example
 * ```ts
 * filesTagged(index, 'ts', or('source', 'config'))
 * ```
 */
export function or<const Name extends string>(...query: TagQuery<Name>[]): { readonly or: TagQuery<Name>[] } {
  return { or: query }
}
