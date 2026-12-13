import { defaultIgnore } from './defaultIgnore'
import { diskCaseOf } from './internal/diskCaseOf'
import { glob } from 'glob'
import { hasMagic } from 'glob'
import { isCaseInsensitive } from './internal/isCaseInsensitive'
import { normalizeGlob } from './internal/normalizeGlob'
import upath from 'upath'

/**
 * The files that globs from the root name: from the root with forward slashes, or absolute when outside it; sorted,
 * each once, in the case they have on disk. Files that begin with a dot are found as any other; folders are not given.
 * A glob without wildcards that names a folder names everything in it (`src` is `src/**`). Where the file system of the
 * root finds a path whatever its case, so do the globs.
 *
 * @param globs - From the root, or absolute. A leading `!` excludes.
 * @param options.ignore - Left out, and not looked into. Default: {@link defaultIgnore}.
 */
export async function expandGlobs(
  globs: readonly string[],
  options: { readonly root: string; readonly ignore?: readonly string[] }
): Promise<string[]> {
  const root = upath.resolve(options.root)
  // A glob without wildcards may name a folder: it names what is in it too
  const withFolder = (one: string) => {
    return hasMagic(one) ? [one] : [one, `${one}/**`]
  }
  const normalized = globs.map(normalizeGlob)
  const includes = normalized
    .filter((one) => {
      return !one.startsWith('!')
    })
    .flatMap(withFolder)
  const excludes = normalized
    .filter((one) => {
      return one.startsWith('!')
    })
    .flatMap((one) => {
      return withFolder(one.slice(1))
    })
  if (includes.length === 0) {
    return []
  }
  const found = await glob(includes, {
    cwd: root,
    absolute: true,
    nodir: true,
    dot: true,
    nocase: isCaseInsensitive(root),
    ignore: [...(options.ignore ?? defaultIgnore), ...excludes],
  })
  const diskCase = diskCaseOf(root)
  return [
    ...new Set(
      found.map((file) => {
        return diskCase(upath.toUnix(file))
      })
    ),
  ].sort()
}
