import type { Config } from '../../../config'
import { FILE_LIST_FILENAME } from '../../../constants'
import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import fs from 'fs-extra'
import { isWindows } from '@bemoje/os/isWindows'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import upath from 'upath'

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has every term of
 * `path` anywhere in it (every file, without one), of the extensions and in the directory of the search. Every path
 * is looked at for every search: no term is missed, and it takes a few milliseconds for 50 000 paths. Not by the
 * contents of the files (`file`): `createContentSearch` reads the files found here.
 */
export function createPathSearch(config: Config, indexDirpath: string): (o: SearchOptions) => string[] {
  const cased = (s: string) => (config.caseInsensitive ? s.toLowerCase() : s)
  const paths = fs.readJsonSync(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
  const casedPaths = config.caseInsensitive ? paths.map(cased) : paths
  return (o) => {
    // A term has one of its alternatives (`.ts|.mjs`)
    const terms = (o.path ?? []).map((term) => alternatives(cased(term))).filter((alts) => alts.length)
    const hasTerms = (casedPath: string) => terms.every((alts) => alts.some((alt) => casedPath.includes(alt)))
    let results = terms.length ? paths.filter((_, i) => hasTerms(casedPaths[i])) : paths

    const exts = new Set((o.ext ?? []).flatMap(alternatives).map(normalizeFileExtension).filter(Boolean))
    if (exts.size) {
      results = results.filter((fspath) => exts.has(upath.extname(fspath).toLowerCase()))
    }

    if (o.cwd !== undefined || o.relative) {
      const dirpath = upath.resolve(o.cwd ?? '.')
      results = results.filter(createDirectoryMatcher(dirpath))
      // Of a path in the directory searched, only the part below it has the terms: not the directory itself
      if (terms.length) {
        results = results.filter((fspath) => hasTerms(cased(upath.relative(dirpath, fspath))))
      }
    }

    return o.relative ? results.map((fspath) => upath.relative(process.cwd(), fspath)) : results
  }
}

/** Whether a path is the directory or below it. */
function createDirectoryMatcher(dirpath: string): (fspath: string) => boolean {
  // Windows paths ignore case: the drive letter of the cwd can be either
  const cased = (fspath: string) => (isWindows() ? fspath.toLowerCase() : fspath)
  const dir = cased(dirpath)
  // Not a sibling that starts with the same name: /a/bc is not in /a/b
  const prefix = dir.endsWith('/') ? dir : `${dir}/`
  return (fspath) => cased(fspath) === dir || cased(fspath).startsWith(prefix)
}
