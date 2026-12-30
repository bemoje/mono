import { isLinux } from './isLinux'
import { isOSX } from './isOSX'
import { isWindows } from './isWindows'

/**
 * Determines the current operating system, `'unknown'` for one that is not Windows, macOS or Linux.
 */
export function getOS(): 'windows' | 'osx' | 'linux' | 'unknown' {
  if (isLinux()) {
    return 'linux'
  }
  if (isOSX()) {
    return 'osx'
  }
  if (isWindows()) {
    return 'windows'
  }
  return 'unknown'
}
