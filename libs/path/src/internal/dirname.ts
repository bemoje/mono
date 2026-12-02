import pathe from 'pathe'
import { root } from '../lib/root'
import toUnix from './toUnix'

/**
 * The parent directory of a path, as node's `path.win32.dirname` returns it, with forward slashes. Unlike pathe's
 * `dirname`, a root is its own parent (`C:/` stays `C:/`, not '/'), a UNC root is kept, and so is the case of the
 * drive letter.
 */
export default function dirname(p: string): string {
  const unix = toUnix(p)
  const start = root(unix)
  // The slash after the root of '//server', which is not a UNC path without its share
  const rest = unix.slice(start.length).replace(/^\//, '')
  return rest.replace(/\/$/, '').includes('/') ? start + pathe.dirname(rest) : start || '.'
}
