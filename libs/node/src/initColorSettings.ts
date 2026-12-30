import colors from 'ansi-colors'
import { inspect } from 'util'
import { isTerminalColorSupported } from './isTerminalColorSupported'
import { once } from 'es-toolkit/function/once'

/**
 * Turns color on or off, by whether the terminal supports it, in what `ansi-colors` colors and in how node prints a
 * value. Both are off where the program has turned `ansi-colors` off.
 */
export const initColorSettings = once(function initColorSettings(): boolean {
  const enabled = colors.enabled && isTerminalColorSupported()
  colors.enabled = enabled
  inspect.defaultOptions.colors = enabled
  return enabled
})
