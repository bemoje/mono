import { normalizeString } from 'pathe'
import { root } from '../lib/root'
import toUnix from './toUnix'

/**
 * Joins the segments as node's `path.win32.join` does, with forward slashes, and keeps a leading './' of the first
 * segment, as `upath.joinSafe` did. Unlike pathe's `join`, it keeps the case of the drive letter, does not go above
 * the root of a drive (`C:/a/../..` is `C:/`, not '/'), and keeps the root of a UNC path.
 */
export default function joinSafe(...segments: string[]): string {
  const parts = segments.map(toUnix).filter(Boolean)
  // As in node: slashes at the start of the joined path begin a UNC path only when the first segment begins one
  const joined = toUnix(parts.join('/'))
  const result = normalize(/^\/\/[^/]/.test(parts[0] ?? '') ? joined : joined.replace(/^\/\//, '/'))
  const first = toUnix(segments[0] ?? '')
  if (first.startsWith('./') && !result.startsWith('./') && !result.startsWith('..')) {
    return `./${result}`
  }
  // '//' alone, which is not a UNC path, and the result has one slash: upath gives it back the other
  if (first.startsWith('//') && !result.startsWith('//')) {
    return `/${result}`
  }
  return result
}

// As node's `path.win32.normalize`: the root is kept as it is, and only the rest is normalized
function normalize(p: string): string {
  // A device path (//./x or //?/C:/x) has a root of its own in normalize, though not in parse
  const start = /^\/\/[.?]\//.exec(p)?.[0] ?? root(p)
  const device = start.replace(/\/$/, '')
  // A path relative to the working directory of a drive (C:a) stays relative
  const isAbsolute = !!start && !/^[A-Za-z]:$/.test(start)
  let tail = normalizeString(p.slice(start.length), !isAbsolute)
  if (!tail && !isAbsolute) {
    tail = '.'
  }
  if (tail && p.endsWith('/')) {
    tail += '/'
  }
  return isAbsolute ? `${device}/${tail}` : device + tail
}
