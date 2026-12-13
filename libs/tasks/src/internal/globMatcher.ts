import { Minimatch } from 'minimatch'
import { isCaseInsensitive } from './isCaseInsensitive'
import { normalizeGlob } from './normalizeGlob'
import { pathFromRoot } from './pathFromRoot'
import upath from 'upath'

/** A path with forward slashes that is absolute: from a slash, or from a drive. */
const ABSOLUTE = /^(?:[a-zA-Z]:)?\//

/** A path in the two forms a glob is matched against: from the root when it is inside it, and absolute. */
type PathForms = { readonly fromRoot: string | undefined; readonly absolute: string }

/**
 * `matchesGlobs` for many files: the globs are compiled once, and the forms of a path are worked out once for all of
 * them. A glob without wildcards names a file or a folder, and matches what is in the folder too. Where the file
 * system of the root finds a path whatever its case, so does the matcher.
 */
export function globMatcher(
  globs: readonly string[],
  root: string,
  orFolderAbove = false
): (file: string) => boolean {
  const nocase = isCaseInsensitive(root)
  const normalized = globs.map(normalizeGlob)
  const compile = (glob: string) => {
    return compiled(glob, root, nocase)
  }
  const includes = normalized
    .filter((glob) => {
      return !glob.startsWith('!')
    })
    .map(compile)
  const excludes = normalized
    .filter((glob) => {
      return glob.startsWith('!')
    })
    .map((glob) => {
      return compile(glob.slice(1))
    })
  const resolvedRoot = upath.resolve(root)
  // The root with one slash at its end: the root of a drive has it already, any other folder does not
  const inRoot = resolvedRoot.replace(/\/?$/, '/')
  const formsOf = (path: string): PathForms => {
    const fromRoot = pathFromRoot(path, resolvedRoot)
    return ABSOLUTE.test(fromRoot)
      ? { fromRoot: undefined, absolute: fromRoot }
      : { fromRoot, absolute: fromRoot === '' ? resolvedRoot : `${inRoot}${fromRoot}` }
  }
  return (file) => {
    const forms = formsOf(file)
    const paths = orFolderAbove ? [forms, ...foldersAbove(forms.absolute).map(formsOf)] : [forms]
    const matches = (matcher: (path: PathForms) => boolean) => {
      return paths.some(matcher)
    }
    return includes.some(matches) && !excludes.some(matches)
  }
}

/** One glob, compiled: whether it matches a path. A glob from the root matches only a path inside the root. */
function compiled(glob: string, root: string, nocase: boolean): (path: PathForms) => boolean {
  const isAbsoluteForm = upath.isAbsolute(glob) || glob === '..' || glob.startsWith('../')
  const pattern = isAbsoluteForm && !upath.isAbsolute(glob) ? upath.join(root, glob) : glob
  const matchers = [new Minimatch(pattern, { dot: true, nocase })]
  if (!matchers[0].hasMagic()) {
    matchers.push(new Minimatch(`${pattern}/**`, { dot: true, nocase }))
  }
  const matches = (path: string) => {
    return matchers.some((matcher) => {
      return matcher.match(path)
    })
  }
  return isAbsoluteForm
    ? ({ absolute }) => {
        return matches(absolute)
      }
    : ({ fromRoot }) => {
        return fromRoot !== undefined && matches(fromRoot)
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
