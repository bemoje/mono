import type { TagQuery } from '../types/TagQuery'

/**
 * Whether a path is selected by a query, given whether it has each tag: what all the arguments select, a `!name`
 * what the tag does not have, a group of alternatives what any of its arguments selects, the other group what all
 * of them do. No argument selects all.
 */
export function queryMatches(query: readonly TagQuery[], has: (name: string) => boolean): boolean {
  return query.every((arg) => {
    if (typeof arg !== 'string') {
      return 'or' in arg
        ? arg.or.some((one) => {
            return queryMatches([one], has)
          })
        : queryMatches(arg.and, has)
    }
    return arg.startsWith('!') ? !has(arg.slice(1)) : has(arg)
  })
}
