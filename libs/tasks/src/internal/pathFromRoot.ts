import upath from 'upath'

/**
 * A path that is from the root already, as the lib keeps it: parts with forward slashes between them, none of them
 * empty, `.` or `..`, with no backslash, no drive and no slash at either end.
 */
const FROM_ROOT = /^(?![a-zA-Z]:)(?!\.{1,2}(?:\/|$))[^\\/]+(?:\/(?!\.{1,2}(?:\/|$))[^\\/]+)*$/

/** A root with forward slashes that is absolute, from a slash or from a drive, and does not end with a slash. */
const ABSOLUTE = /^(?:[a-zA-Z]:)?\/(?:.*[^/])?$/

/**
 * A path as the lib stores and shows it: from the root, with forward slashes, when it is inside the root (`''` for the
 * root itself), and absolute when it is outside. A path that is in that form already is given as it is, with nothing
 * worked out: the lib asks for the paths it keeps again and again (each glob of a task against each of its files).
 */
export default function pathFromRoot(filepath: string, root: string): string {
  if (FROM_ROOT.test(filepath)) {
    return filepath
  }
  // An absolute path that is the root, a slash, and a path in that form (what a walk of the root finds)
  if (ABSOLUTE.test(root) && filepath.startsWith(root) && filepath[root.length] === '/') {
    const inside = filepath.slice(root.length + 1)
    if (FROM_ROOT.test(inside)) {
      return inside
    }
  }
  const absolute = upath.resolve(root, filepath)
  const relative = upath.relative(root, absolute)
  return relative === '..' || relative.startsWith('../') || upath.isAbsolute(relative) ? absolute : relative
}
