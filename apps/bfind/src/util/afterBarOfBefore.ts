import { isWindows } from '@bemoje/os/isWindows'

/**
 * Rewrites an alternative of a path glob that came after a `|`, so that it matches what it matched in an earlier
 * version.
 *
 * In that version, the glob library got the whole glob. A `**` at the start of such an alternative did not match a slash
 * there, so it stood for the root of a drive only.
 */
export function afterBarOfBefore(alternative: string): string {
  return alternative.replace(/^\*\*(?=\/)/, isWindows() ? '?:' : '')
}
