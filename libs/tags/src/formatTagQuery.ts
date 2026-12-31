import type { TagQuery } from './types/TagQuery'

/**
 * A query as words, as they are typed on a command line, where it can be said so: `ts !test source+config`. A
 * group of alternatives that are not all names is written `'or(...)'`, and a group of which all must hold
 * `'and(...)'`, with a comma and a space between their arguments.
 */
export function formatTagQuery(query: readonly TagQuery[]): string {
  return query
    .map((arg) => {
      return formatArg(arg, { isTop: true })
    })
    .join(' ')
}

function formatArg(arg: TagQuery, { isTop }: { isTop: boolean }): string {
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
            return formatArg(one, { isTop: false })
          })
          .join(', ')})`
  }
  return `and(${arg.and
    .map((one) => {
      return formatArg(one, { isTop: false })
    })
    .join(', ')})`
}
