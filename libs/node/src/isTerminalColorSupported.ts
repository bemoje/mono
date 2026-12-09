import colors from 'ansi-colors'
import { once } from 'es-toolkit/function/once'

/**
 * Check if colored terminal output is (probably) supported.
 */
export const isTerminalColorSupported = once(function isTerminalColorSupported() {
  const { NODE_DISABLE_COLORS, NO_COLOR, TERM } = process.env
  return (colors.enabled =
    colors.enabled &&
    !NODE_DISABLE_COLORS &&
    NO_COLOR == null &&
    TERM !== 'dumb' &&
    process.stdout &&
    process.stdout.isTTY)
})
