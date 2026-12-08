import type { Config } from '../../config'
import { DIR_LIST_FILEPATH } from '../../constants'
import type { SearchOptions } from './SearchOptions'
import { TrieMap } from '../../util/TrieMap'
import { alternatives } from '../../util/alternatives'
import { createTermsMatcher } from './createTermsMatcher'
import { filterByDirectory } from './filter/filterByDirectory'
import fs from 'fs-extra'
import { loadIndexPaths } from './loadIndexPaths'
import { loadIndexTrie } from './loadIndexTrie'
import { lookupFilepaths } from './lookupFilepaths'
import { lookupIndices } from './lookupIndices'
import { normalizeFileExtension } from '../../util/normalizeFileExtension'
import { normalizeSearchKeys } from './normalizeSearchKeys'
import upath from 'upath'

/**
 * Searches the index: the paths of the files that have every term of `path` anywhere in them (every file, without
 * one), narrowed by the options of the search, but not by the contents of the files (`file`). The parts of the index
 * that it loads stay loaded for the next search.
 */
export function createIndexSearch(config: Config): (o: SearchOptions) => string[] {
  const TRIE = new TrieMap<number[]>()
  const FILEPATHS = loadIndexPaths()
  const DIRS = loadDirs()
  const withPathsBelow = createPathsBelow(FILEPATHS, DIRS, config.caseInsensitive)
  return (o) => {
    const keys = o.path ?? []
    // Files only: a search of directories is for a command of its own
    const isFile = (index: number) => !DIRS.has(index)
    let results: string[]
    if (keys.length) {
      // The index is asked for every alternative of a term: the paths of each are found
      const normalized = normalizeSearchKeys(config, keys.flatMap(alternatives))
      const keyList = [...normalized]
      const indices = lookupIndices(normalized, loadIndexTrie(normalized, TRIE)).map((found, i) => {
        return withPathsBelow(found, keyList[i])
      })
      results = lookupFilepaths(config, keys, indices, FILEPATHS, isFile)
    } else {
      results = FILEPATHS.filter((_, index) => isFile(index))
    }
    const exts = new Set((o.ext ?? []).flatMap(alternatives).map(normalizeFileExtension).filter(Boolean))
    if (exts.size) {
      results = results.filter((fspath) => exts.has(upath.extname(fspath).toLowerCase()))
    }
    if (o.cwd || o.relative) {
      results = filterByDirectory(results, process.cwd())
      // Of a path in the current working directory, only the part below it has the terms: not the directory itself
      if (keys.length) {
        const matches = createTermsMatcher(config, keys)
        results = results.filter((fspath) => matches(upath.relative(process.cwd(), fspath)))
      }
    }
    if (o.relative) {
      results = results.map((fspath) => upath.relative(process.cwd(), fspath))
    }
    return results
  }
}

/**
 * The index holds the words of the name of each path, not of the directories above it. Yet a term is in a path when
 * it is in the name of any directory above it: so a directory found for a term brings every path below it, and so does
 * a directory above those indexed (a root directory, and those above it) when its path has the term.
 */
function createPathsBelow(
  FILEPATHS: string[],
  DIRS: Set<number>,
  caseInsensitive: boolean
): (found: Set<number>, key: string) => Set<number> {
  const indexOfDir = new Map([...DIRS].map((index) => [FILEPATHS[index], index]))
  const children = new Map<number, number[]>()
  // The paths whose directory is not indexed, by the path of that directory
  const tops = new Map<string, number[]>()
  FILEPATHS.forEach((fspath, index) => {
    const dirpath = upath.dirname(fspath)
    const parent = indexOfDir.get(dirpath)
    if (parent === undefined) {
      tops
        .set(dirpath, tops.get(dirpath) ?? [])
        .get(dirpath)!
        .push(index)
    } else {
      children
        .set(parent, children.get(parent) ?? [])
        .get(parent)!
        .push(index)
    }
  })
  const addWithPathsBelow = (index: number, into: Set<number>) => {
    const stack = [index]
    while (stack.length) {
      const next = stack.pop()!
      into.add(next)
      for (const child of children.get(next) ?? []) {
        stack.push(child)
      }
    }
  }
  return (found, key) => {
    const result = new Set<number>()
    for (const index of found) {
      addWithPathsBelow(index, result)
    }
    for (const [dirpath, indices] of tops) {
      if ((caseInsensitive ? dirpath.toLowerCase() : dirpath).includes(key)) {
        for (const index of indices) {
          addWithPathsBelow(index, result)
        }
      }
    }
    return result
  }
}

/** The indices of the paths of the index that are directories. */
function loadDirs(): Set<number> {
  if (!fs.existsSync(DIR_LIST_FILEPATH)) {
    throw new Error('The index does not say which paths are directories. Run `bfind index` to build it anew.')
  }
  return new Set(fs.readJsonSync(DIR_LIST_FILEPATH) as number[])
}
