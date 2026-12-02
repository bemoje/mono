import globMatcher from './globMatcher'

/**
 * Whether a file (from the root, or absolute) is matched by globs from the root: one that does not begin with `!`
 * matches it, and none that does. With `orFolderAbove`, a glob that matches a folder above the file matches it too.
 *
 * A glob from the root is matched against the file's path from the root; an absolute glob, or one that goes up from the
 * root (`../`), against its absolute path. Files that begin with a dot are matched as any other.
 */
export default function matchesGlobs(
  file: string,
  globs: readonly string[],
  root: string,
  orFolderAbove = false
): boolean {
  return globMatcher(globs, root, orFolderAbove)(file)
}
