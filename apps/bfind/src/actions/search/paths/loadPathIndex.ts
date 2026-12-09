import { DIR_LIST_FILENAME } from '../../../constants'
import { FILE_LIST_FILENAME } from '../../../constants'
import { TrieMap } from '../../../util/TrieMap'
import { WORD_TRIE_DIRNAME } from '../../../constants'
import fs from 'fs-extra'
import upath from 'upath'

/** The index of the paths in memory, as a search asks it. */
export type PathIndex = {
  /** Every path indexed, files and directories. A path is known by its position here. */
  paths: string[]
  isFile(position: number): boolean
  /**
   * The positions of the paths that have the key in them: in a word of their name, or in the name of a directory
   * above them. A key is a word as the index holds them (`normalizeKeys`), or the start of one.
   */
  lookup(key: string): Set<number>
}

/**
 * Loads the index in `indexDirpath`, as `saveIndex` wrote it. What it holds, and how a key is found in it:
 *
 * - The trie has, for each word of the name of a path, the word and every ending of it (`index`, `ndex`, `dex`,
 *   `ex`), each with the positions of the paths named so. So the keys of the trie that start with the key asked for
 *   are the words that have it anywhere in them. It is a file for each first character, read when a key first
 *   starts with it, and kept for the next search.
 * - Only the name of a path is indexed, not the directories above it. So a directory that is found brings every
 *   path below it, and so does a directory above those indexed (a root directory, and those above it) when its path
 *   has the key.
 */
export function loadPathIndex(indexDirpath: string, caseInsensitive: boolean): PathIndex {
  const paths = fs.readJsonSync(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
  const dirs = new Set(fs.readJsonSync(upath.join(indexDirpath, DIR_LIST_FILENAME)) as number[])
  const trie = new TrieMap<number[]>()
  const loadTrieOf = (key: string) => {
    const char = key.charAt(0)
    const fpath = upath.join(indexDirpath, WORD_TRIE_DIRNAME, `${char}.json`)
    if (!(char in trie.root) && fs.existsSync(fpath)) {
      trie.root[char] = fs.readJsonSync(fpath)
    }
  }

  // The paths in each directory, by its position; of a directory that is not indexed, by its path
  const positionOfDir = new Map([...dirs].map((position) => [paths[position], position]))
  const children = new Map<number, number[]>()
  const tops = new Map<string, number[]>()
  const addTo = <K>(map: Map<K, number[]>, key: K, position: number) => {
    map
      .set(key, map.get(key) ?? [])
      .get(key)!
      .push(position)
  }
  paths.forEach((fspath, position) => {
    const dirpath = upath.dirname(fspath)
    const parent = positionOfDir.get(dirpath)
    if (parent === undefined) {
      addTo(tops, dirpath, position)
    } else {
      addTo(children, parent, position)
    }
  })
  const addWithPathsBelow = (position: number, into: Set<number>) => {
    // What is there already has what is below it there too
    if (into.has(position)) {
      return
    }
    const stack = [position]
    while (stack.length) {
      const next = stack.pop()!
      into.add(next)
      for (const child of children.get(next) ?? []) {
        stack.push(child)
      }
    }
  }

  return {
    paths,
    isFile: (position) => !dirs.has(position),
    lookup(key) {
      const found = new Set<number>()
      loadTrieOf(key)
      for (const positions of trie.values(key)) {
        for (const position of positions) {
          addWithPathsBelow(position, found)
        }
      }
      for (const [dirpath, positions] of tops) {
        if ((caseInsensitive ? dirpath.toLowerCase() : dirpath).includes(key)) {
          for (const position of positions) {
            addWithPathsBelow(position, found)
          }
        }
      }
      return found
    },
  }
}
