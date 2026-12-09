import colors from 'ansi-colors'
import { inspect } from 'util'
import { isTerminalColorSupported } from './isTerminalColorSupported'
import { once } from 'es-toolkit/function/once'

/**
 * Initializes color settings for the terminal and Node.js inspect utility based on terminal support.
 */
export const initColorSettings = once(function initColorSettings() {
  const enabled = isTerminalColorSupported()
  colors.enabled = enabled
  inspect.defaultOptions.colors = enabled
  return enabled
})
