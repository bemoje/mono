import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { findWhichStreamsAreInherited } from './findWhichStreamsAreInherited'

/**
 * Whether a child on Windows is in the console of this process, where Ctrl+C reaches it. Node gives a hidden child
 * that inherits no handle of this process, also none past the standard three (`stdio[3]` on), a console of its own,
 * with no window; a `detached` one is never in it (`startChildHeldInHiddenConsoleOnWindows`).
 */
export function doesChildShareConsoleOnWindows(options: Options | SyncOptions): boolean {
  const inherited = findWhichStreamsAreInherited(options)
  return (
    !('detached' in options && options.detached) &&
    (inherited.input || inherited.output || inherited.other || options.windowsHide === false)
  )
}
