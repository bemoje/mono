import type { Config } from '../../../config'
import type { PathIndex } from './loadPathIndex'
import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import { isWindows } from '@bemoje/os/isWindows'
import { loadPathIndex } from './loadPathIndex'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import { normalizeKeys } from '../../../util/normalizeKeys'
import upath from 'upath'

/**
 * Searches the paths of the index in `indexDirpath`, in memory: the files whose path has every term of `path`
 * anywhere in it (every file, without one), of the extensions and in the directory of the search. Not by the
 * contents of the files (`file`): `createContentSearch` reads the files found here.
 */
export function createPathSearch(config: Config, indexDirpath: string): (o: SearchOptions) => string[] {
  const index = loadPathIndex(indexDirpath, config.caseInsensitive)
  return (o) => {
    const terms = o.path ?? []
    // Files only: a search of directories is for a command of its own
    let results = terms.length
      ? findByTerms(config, index, terms)
      : index.paths.filter((_, position) => index.isFile(position))

    const exts = new Set((o.ext ?? []).flatMap(alternatives).map(normalizeFileExtension).filter(Boolean))
    if (exts.size) {
      results = results.filter((fspath) => exts.has(upath.extname(fspath).toLowerCase()))
    }

    if (o.cwd !== undefined || o.relative) {
      const dirpath = upath.resolve(o.cwd ?? '.')
      results = results.filter(createDirectoryMatcher(dirpath))
      // Of a path in the directory searched, only the part below it has the terms: not the directory itself
      if (terms.length) {
        const matches = createTermsMatcher(config, terms)
        results = results.filter((fspath) => matches(upath.relative(dirpath, fspath)))
      }
    }

    return o.relative ? results.map((fspath) => upath.relative(process.cwd(), fspath)) : results
  }
}

/**
 * The files whose path has every term. The index holds the words of the names, and a term is any part of a path
 * (`src/index.t`), so it takes two steps: the index gives every path that has a word of a term in it, and of those,
 * the ones whose path has every term whole are kept.
 */
function findByTerms(config: Config, index: PathIndex, terms: string[]): string[] {
  const candidates = new Set<number>()
  for (const key of termKeys(config, terms)) {
    for (const position of index.lookup(key)) {
      candidates.add(position)
    }
  }
  const matches = createTermsMatcher(config, terms)
  const results: string[] = []
  for (const position of candidates) {
    if (index.isFile(position) && matches(index.paths[position])) {
      results.push(index.paths[position])
    }
  }
  return results
}

/** The words of the terms, of each alternative of them, as the index holds the words of a name. */
function termKeys(config: Config, terms: string[]): Set<string> {
  const parts = terms.flatMap(alternatives).map((part) => upath.normalizeTrim(part))
  const isDir = !upath.basename(parts.at(-1)!).includes('.')
  return normalizeKeys(config, parts.join(' '), isDir)
}

/** Whether a path has every term, a term when it has one of its alternatives (`.ts|.mjs`). */
function createTermsMatcher(config: Config, terms: string[]): (fspath: string) => boolean {
  const cased = (s: string) => (config.caseInsensitive ? s.toLowerCase() : s)
  const casedTerms = terms.map((term) => alternatives(cased(term))).filter((alts) => alts.length)
  return (fspath) => {
    const casedPath = cased(fspath)
    return casedTerms.every((alts) => alts.some((alt) => casedPath.includes(alt)))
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
