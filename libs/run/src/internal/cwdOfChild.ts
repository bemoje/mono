import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'

/** The directory the child starts in, as a path: the one given, also as a file URL, or else that of this process. */
export function cwdOfChild(options: Options | SyncOptions): string {
  return options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
}
