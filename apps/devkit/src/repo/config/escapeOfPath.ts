import { escape } from 'minimatch'

/** A path as a glob that matches it alone. */
export function escapeOfPath(path: string): string {
  return escape(path, { magicalBraces: true })
}
