import upath from 'upath'

/**
 * A path as the lib stores and shows it: from the root, with forward slashes, when it is inside the root (`''` for the
 * root itself), and absolute when it is outside.
 */
export default function pathFromRoot(filepath: string, root: string): string {
  const absolute = upath.resolve(root, filepath)
  const relative = upath.relative(root, absolute)
  return relative === '..' || relative.startsWith('../') || upath.isAbsolute(relative) ? absolute : relative
}
