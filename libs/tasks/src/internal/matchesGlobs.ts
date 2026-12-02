import { minimatch } from 'minimatch'
import normalizeGlob from './normalizeGlob'
import pathFromRoot from './pathFromRoot'
import upath from 'upath'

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
  const absolute = upath.resolve(root, file)
  const paths = orFolderAbove ? [absolute, ...foldersAbove(absolute)] : [absolute]
  const matches = (glob: string) => paths.some((path) => matchesGlob(path, glob, root))
  const normalized = globs.map(normalizeGlob)
  const includes = normalized.filter((glob) => !glob.startsWith('!'))
  const excludes = normalized.filter((glob) => glob.startsWith('!')).map((glob) => glob.slice(1))
  return includes.some(matches) && !excludes.some(matches)
}

/** Whether one glob matches one absolute path. */
function matchesGlob(absolute: string, glob: string, root: string): boolean {
  if (upath.isAbsolute(glob)) {
    return minimatch(absolute, glob, { dot: true })
  }
  if (glob === '..' || glob.startsWith('../')) {
    return minimatch(absolute, upath.join(root, glob), { dot: true })
  }
  const fromRoot = pathFromRoot(absolute, root)
  return !upath.isAbsolute(fromRoot) && minimatch(fromRoot, glob, { dot: true })
}

/** The folders above an absolute path, the nearest first, up to the top. */
function foldersAbove(absolute: string): string[] {
  const folders: string[] = []
  for (let folder = upath.dirname(absolute); !folders.includes(folder); folder = upath.dirname(folder)) {
    folders.push(folder)
  }
  return folders
}
