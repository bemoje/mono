import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import { fileURLToPath } from 'node:url'

/** The folder the child starts in, as a path: `cwd`, also a file URL, or else the one of this process. */
export default function cwdOfChild(options: Options | SyncOptions): string {
  return options.cwd instanceof URL ? fileURLToPath(options.cwd) : (options.cwd ?? process.cwd())
}
