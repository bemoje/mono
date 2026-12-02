import lineColumnFinder from './internal/lineColumnFinder'

/**
 * Easily perform regex 'exec' on a string. An iterable is returned which steps through the exec process and yields all the details you might need.
 * @param regex The regular expression object
 * @returns An array with an object for each match, in the order they are found.
 * @throws If the provided regex is not a RegExp instance.
 * @param string The string to perform the operation on
 * @example ```ts
 * const regex = /(?<g1>a)/g
 * const str = 'Anthony wants a girlfriend.'
 * console.log([...rexec(regex, str)])
 * // [
 * // 	{
 * //     index: 9,
 * //     lastIndex: 10,
 * //     location: [1, 9],
 * //     groups: { g1: 'a' },
 * //     match: 'a',
 * //   },
 * //   {
 * //     index: 14,
 * //     lastIndex: 15,
 * //     location: [1, 14],
 * //     groups: { g1: 'a' },
 * //     match: 'a',
 * //   },
 * // ]
 * ```
 */
export function rexec(regex: RegExp, string: string): RexecResult[] {
  // A regex of its own: the given one keeps its lastIndex, and every match is found, also without the g flag
  const global = new RegExp(regex.source, regex.global ? regex.flags : `${regex.flags}g`)
  const findLineColumn = lineColumnFinder(() => string)
  // matchAll steps past a match that is empty, where a loop of exec would find it again forever
  return Array.from(string.matchAll(global), (match) => {
    const { line, column } = findLineColumn(match.index)
    return {
      index: match.index,
      lastIndex: match.index + match[0].length,
      location: [line, column],
      groups: Object.assign({}, match.groups),
      match: match[0],
    }
  })
}

export interface RexecResult {
  index: number
  lastIndex: number
  location: [line: number, col: number]
  groups: Record<string, string>
  match: string
}
