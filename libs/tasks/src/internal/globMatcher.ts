import { Minimatch } from 'minimatch'
import isCaseInsensitive from './isCaseInsensitive'
import normalizeGlob from './normalizeGlob'
import pathFromRoot from './pathFromRoot'
import upath from 'upath'

/**
 * `matchesGlobs` for many files: the globs are compiled once. A glob without wildcards names a file or a folder, and
 * matches what is in the folder too. Where the file system of the root finds a path whatever its case, so does the
 * matcher.
 */
export default function globMatcher(
  globs: readonly string[],
  root: string,
  orFolderAbove = false
): (file: string) => boolean {
  const nocase = isCaseInsensitive(root)
  const normalized = globs.map(normalizeGlob)
  const compile = (glob: string) => compiled(glob, root, nocase)
  const includes = normalized.filter((glob) => !glob.startsWith('!')).map(compile)
  const excludes = normalized.filter((glob) => glob.startsWith('!')).map((glob) => compile(glob.slice(1)))
  return (file) => {
    const absolute = upath.resolve(root, file)
    const paths = orFolderAbove ? [absolute, ...foldersAbove(absolute)] : [absolute]
    const matches = (matcher: (absolute: string) => boolean) => paths.some(matcher)
    return includes.some(matches) && !excludes.some(matches)
  }
}

/** One glob, compiled: whether it matches an absolute path. */
function compiled(glob: string, root: string, nocase: boolean): (absolute: string) => boolean {
  const isAbsoluteForm = upath.isAbsolute(glob) || glob === '..' || glob.startsWith('../')
  const pattern = isAbsoluteForm && !upath.isAbsolute(glob) ? upath.join(root, glob) : glob
  const matchers = [new Minimatch(pattern, { dot: true, nocase })]
  if (!matchers[0].hasMagic()) {
    matchers.push(new Minimatch(`${pattern}/**`, { dot: true, nocase }))
  }
  const matches = (path: string) => matchers.some((matcher) => matcher.match(path))
  if (isAbsoluteForm) {
    return matches
  }
  return (absolute) => {
    const fromRoot = pathFromRoot(absolute, root)
    return !upath.isAbsolute(fromRoot) && matches(fromRoot)
  }
}

/** The folders above an absolute path, the nearest first, up to the top. */
function foldersAbove(absolute: string): string[] {
  const folders: string[] = []
  for (let folder = upath.dirname(absolute); !folders.includes(folder); folder = upath.dirname(folder)) {
    folders.push(folder)
  }
  return folders
}
