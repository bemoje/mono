import { defaultIgnore } from './defaultIgnore'
import { glob } from 'glob'
import normalizeGlob from '../internal/normalizeGlob'
import pathFromRoot from '../internal/pathFromRoot'
import upath from 'upath'

/**
 * The files that globs from the root name: from the root with forward slashes, or absolute when outside it; sorted,
 * each once. Files that begin with a dot are found as any other; folders are not given.
 *
 * @param globs - From the root, or absolute. A leading `!` excludes.
 * @param options.ignore - Left out, and not looked into. Default: {@link defaultIgnore}.
 */
export async function expandGlobs(
  globs: readonly string[],
  options: { readonly root: string; readonly ignore?: readonly string[] }
): Promise<string[]> {
  const root = upath.resolve(options.root)
  const normalized = globs.map(normalizeGlob)
  const includes = normalized.filter((one) => !one.startsWith('!'))
  const excludes = normalized.filter((one) => one.startsWith('!')).map((one) => one.slice(1))
  if (includes.length === 0) {
    return []
  }
  const found = await glob(includes, {
    cwd: root,
    absolute: true,
    nodir: true,
    dot: true,
    ignore: [...(options.ignore ?? defaultIgnore), ...excludes],
  })
  return [...new Set(found.map((file) => pathFromRoot(upath.toUnix(file), root)))].sort()
}
