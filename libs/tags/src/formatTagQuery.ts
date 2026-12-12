import type { TagQuery } from './types/TagQuery'

/**
 * A query as words, as `parseTagQuery` reads them, where it can be said so: `ts !test source+config`. An `or` of
 * other than names is written `or(...)`, and an `and` `and(...)`, with a comma and a space between their arguments.
 */
export function formatTagQuery(query: readonly TagQuery[]): string {
  return query
    .map((arg) => {
      return formatArg(arg, true)
    })
    .join(' ')
}

function formatArg(arg: TagQuery, isTop: boolean): string {
  if (typeof arg === 'string') {
    return arg
  }
  if ('or' in arg) {
    return isTop &&
      arg.or.length > 1 &&
      arg.or.every((one) => {
        return typeof one === 'string'
      })
      ? arg.or.join('+')
      : `or(${arg.or
          .map((one) => {
            return formatArg(one, false)
          })
          .join(', ')})`
  }
  return `and(${arg.and
    .map((one) => {
      return formatArg(one, false)
    })
    .join(', ')})`
}
