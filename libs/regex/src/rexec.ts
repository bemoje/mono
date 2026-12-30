import type { RexecResult } from './types/RexecResult'
import { lineColumnFinder } from './internal/lineColumnFinder'
import type * as example from '../examples/rexec.example'

/**
 * Easily perform regex 'exec' on a string, with all the details of each match that you might need.
 * @returns An array with an object for each match, in the order they are found.
 * @throws If the provided regex is not a RegExp instance.
 * @see {@link example}
 */
export function rexec(regex: RegExp, string: string): RexecResult[] {
  // A regex of its own: the given one stays where it was, and every match is
  // found, also without the g flag
  const global = new RegExp(regex.source, regex.global ? regex.flags : `${regex.flags}g`)
  const findLineColumn = lineColumnFinder(() => {
    return string
  })
  // Unlike a loop of exec, this steps past a match that is empty, instead of
  // finding it again forever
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
