import { isWindows } from '@bemoje/os/isWindows'

// A drive, its letter also as a glob, or a share. A path without one depends on
// the current drive
const START_ON_WINDOWS = /^(?:(?:[a-z?*]|\[[^\]\\/]+]|\{[^}\\/]+}):|[\\/])[\\/]/i

/** Whether a glob matches the same from every directory, by how it starts. */
export function isAbsoluteGlob(glob: string): boolean {
  return isWindows() ? START_ON_WINDOWS.test(glob) : glob.startsWith('/')
}
