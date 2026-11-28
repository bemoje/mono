import colors from 'ansi-colors'
import { once } from 'es-toolkit'

/**
 * Check if colored terminal output is (probably) supported.
 */
export const isTerminalColorSupported = once(function isTerminalColorSupported() {
  const { FORCE_COLOR, NODE_DISABLE_COLORS, NO_COLOR, TERM } = process.env
  return (colors.enabled =
    colors.enabled &&
    !NODE_DISABLE_COLORS &&
    NO_COLOR == null &&
    TERM !== 'dumb' &&
    ((FORCE_COLOR != null && FORCE_COLOR !== '0') || (process.stdout && process.stdout.isTTY)))
})
