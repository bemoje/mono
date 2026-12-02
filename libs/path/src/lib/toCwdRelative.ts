import joinSafe from '../internal/joinSafe'
import pathe from 'pathe'
import { root } from './root'

/**
 * Solve the relative path from the process.cwd() path to the {p} path.
 * At times we have two absolute paths, and we need to derive the relative path from one to the other.
 * This is actually the reverse transform of path.resolve.
 */
export function toCwdRelative(p: string) {
  const cwd = process.cwd()
  if (process.platform !== 'win32') {
    return pathe.relative(cwd, p)
  }
  // As in node on Windows: two paths are not told apart by the case of their letters
  const from = resolve(cwd, cwd)
  const to = resolve(cwd, p)
  const fromParts = from.split('/').filter(Boolean)
  const toParts = to.split('/').filter(Boolean)
  let common = 0
  while (
    common < fromParts.length &&
    common < toParts.length &&
    fromParts[common].toLowerCase() === toParts[common].toLowerCase()
  ) {
    common++
  }
  // Nothing in common: another drive, or a UNC path
  return common ? [...fromParts.slice(common).map(() => '..'), ...toParts.slice(common)].join('/') : to
}

// As node's `path.win32.resolve` with one path: a path from the root (/x) is on the drive of the working directory,
// and a path relative to a drive (C:x) is relative to the working directory when it is on that drive
function resolve(cwd: string, p: string): string {
  const start = root(p)
  const cwdDrive = /^[A-Za-z]:/.exec(cwd)?.[0]
  const resolved =
    start === ''
      ? joinSafe(cwd, p)
      : start === '/'
        ? joinSafe(root(cwd), p)
        : /^[A-Za-z]:$/.test(start)
          ? joinSafe(start.toLowerCase() === cwdDrive?.toLowerCase() ? cwd : `${start}/`, p.slice(2))
          : joinSafe(p)
  return resolved === root(resolved) ? resolved : resolved.replace(/\/$/, '')
}
