import { styleText } from 'node:util'

/**
 * Whether what this process prints to stdout is to have color, as node itself decides it: `FORCE_COLOR` says it where it
 * is set, and else there is none in a pipe or a file, for `NO_COLOR`, or on a terminal that has none.
 */
export function isTerminalColorSupported(): boolean {
  return styleText('red', 'x') !== 'x'
}
