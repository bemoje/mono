import { Minimatch } from 'minimatch'
import normalizeGlob from './normalizeGlob'
import pathFromRoot from './pathFromRoot'
import upath from 'upath'

/** `matchesGlobs` for many files: the globs are compiled once. */
export default function globMatcher(
  globs: readonly string[],
  root: string,
  orFolderAbove = false
): (file: string) => boolean {
  const normalized = globs.map(normalizeGlob)
  const compile = (glob: string) => compiled(glob, root)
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
function compiled(glob: string, root: string): (absolute: string) => boolean {
  if (upath.isAbsolute(glob) || glob === '..' || glob.startsWith('../')) {
    const matcher = new Minimatch(upath.isAbsolute(glob) ? glob : upath.join(root, glob), { dot: true })
    return (absolute) => matcher.match(absolute)
  }
  const matcher = new Minimatch(glob, { dot: true })
  return (absolute) => {
    const fromRoot = pathFromRoot(absolute, root)
    return !upath.isAbsolute(fromRoot) && matcher.match(fromRoot)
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
