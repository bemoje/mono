import colors from 'ansi-colors'
import { inspect } from 'util'
import { isTerminalColorSupported } from './isTerminalColorSupported'
import { once } from 'es-toolkit'

export const initColorSettings = once(function initColorSettings() {
  const enabled = isTerminalColorSupported()
  colors.enabled = enabled
  inspect.defaultOptions.colors = enabled
  return enabled
})
