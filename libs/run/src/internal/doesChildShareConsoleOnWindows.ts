import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import findWhichStandardStreamsAreInherited from './findWhichStandardStreamsAreInherited'

/**
 * Whether a child on Windows is in the console of this process, where Ctrl+C reaches it. Node gives a hidden child
 * that inherits no standard stream a console of its own, with no window, and a `detached` one none.
 */
export default function doesChildShareConsoleOnWindows(options: Options | SyncOptions): boolean {
  const inherited = findWhichStandardStreamsAreInherited(options)
  return (
    !('detached' in options && options.detached) &&
    (inherited.input || inherited.output || options.windowsHide === false)
  )
}
