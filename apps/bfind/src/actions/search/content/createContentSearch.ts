import { alternatives } from '../../../util/alternatives'
import fs from 'node:fs/promises'
import { isBinary } from 'istextorbinary'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { splitWords } from '../../../util/splitWords'
import upath from 'upath'

/** How many files are read at once. */
const CONCURRENCY = 16

/**
 * The words kept of the files read have at most this many characters, which is up to twice as many bytes. Over it,
 * the files read first are forgotten, and read again when a search asks for them.
 */
const MAX_KEPT_CHARS = 250_000_000

/** How often, at most, `onProgress` is called while files are read. */
const PROGRESS_MS = 50

/** A file with a zero byte among this many of its first bytes is taken for one that is no text. */
const BYTES_LOOKED_AT_FOR_TEXT = 8000

/** How far a search of the contents of files has come. */
export type ContentSearchProgress = {
  /** the paths whose files have every term, in the order they were found */
  matches: string[]
  /** how many of the files are searched */
  searched: number
  total: number
  done: boolean
}

/**
 * Searches the contents of files for terms in the background: `start` returns the progress at once, which grows as
 * files are read, and calls `onProgress` as it does. A file has a term when its text has it, ignoring case.
 * Only the words of a file are kept, so a file read before is searched again at once. And a file that did not match
 * is not searched again for terms that only narrow those it was searched for, as when more of a term is typed.
 * A file larger than `maxMB` megabytes is not searched.
 */
export function createContentSearch(
  maxMB: number,
  onProgress: () => void
): {
  start: (paths: string[], terms: string[]) => ContentSearchProgress
  stop: () => void
} {
  // The unique words of each file read, lower case, a line each: the files read first are the first
  const wordsOf = new Map<string, string>()
  let keptChars = 0
  // The files that are not searched: too large, binary or unreadable
  const unsearchable = new Set<string>()
  const keep = (fspath: string, words: string | null) => {
    if (words === null) {
      unsearchable.add(fspath)
      return
    }
    wordsOf.set(fspath, words)
    keptChars += words.length
    for (const [oldest, oldestWords] of wordsOf) {
      if (keptChars <= MAX_KEPT_CHARS) {
        break
      }
      wordsOf.delete(oldest)
      keptChars -= oldestWords.length
    }
  }
  // Each search has a number: one that is not the last stops
  let current = 0
  const read = limitAsync(async (fspath: string, search: number): Promise<string | null> => {
    if (search !== current || unsearchable.has(fspath)) {
      return null
    }
    let words = wordsOf.get(fspath) ?? null
    if (words === null) {
      words = await readWords(fspath, maxMB * 1024 * 1024)
      keep(fspath, words)
    }
    return words
  }, CONCURRENCY)
  // The search before this one: its terms, the files it searched, and those of them that matched
  let last: { terms: string[][]; searched: Set<string>; matched: Set<string> } | undefined

  return {
    start(paths, terms) {
      const search = ++current
      // Each term is found when one of its alternatives is (`class|abstract`)
      const lowered = terms.map((term) => alternatives(term.toLowerCase())).filter((alts) => alts.length)
      const progress: ContentSearchProgress = { matches: [], searched: 0, total: paths.length, done: false }
      const before = last && narrows(lowered, last.terms) ? last : undefined
      const now = { terms: lowered, searched: new Set<string>(), matched: new Set<string>() }
      last = now
      const hasTerms = (words: string) => lowered.every((alts) => alts.some((alt) => words.includes(alt)))
      const check = (fspath: string, words: string | null) => {
        progress.searched++
        now.searched.add(fspath)
        if (words !== null && hasTerms(words)) {
          progress.matches.push(fspath)
          now.matched.add(fspath)
        }
      }
      const unread: string[] = []
      for (const fspath of paths) {
        if (unsearchable.has(fspath) || (before?.searched.has(fspath) && !before.matched.has(fspath))) {
          // No match, without a look at it
          check(fspath, null)
        } else if (wordsOf.has(fspath)) {
          // Read before: searched at once
          check(fspath, wordsOf.get(fspath)!)
        } else {
          unread.push(fspath)
        }
      }
      progress.done = !unread.length
      if (progress.done) {
        return progress
      }
      let reported = Date.now()
      void Promise.all(
        unread.map(async (fspath) => {
          const words = await read(fspath, search)
          if (search !== current) {
            return
          }
          check(fspath, words)
          if (Date.now() - reported >= PROGRESS_MS) {
            reported = Date.now()
            onProgress()
          }
        })
      ).then(() => {
        if (search === current) {
          progress.done = true
          onProgress()
        }
      })
      return progress
    },
    stop() {
      current++
    },
  }
}

/**
 * Whether a file that has the terms has those of `before` too: each term of `before` has a term here whose every
 * alternative has an alternative of it in it. As `usem` before `useme`, and one term before two.
 */
function narrows(terms: string[][], before: string[][]): boolean {
  return before.every((beforeAlts) => {
    return terms.some((alts) => alts.every((alt) => beforeAlts.some((beforeAlt) => alt.includes(beforeAlt))))
  })
}

/** The unique words of a file, lower case, a line each, or null for one that is too large, binary or unreadable. */
async function readWords(fspath: string, maxBytes: number): Promise<string | null> {
  try {
    // An extension that is known to be binary is not read; one that is not known is
    if (isBinary(upath.basename(fspath)) || (await fs.stat(fspath)).size > maxBytes) {
      return null
    }
    const buffer = await fs.readFile(fspath)
    if (buffer.subarray(0, BYTES_LOOKED_AT_FOR_TEXT).includes(0)) {
      return null
    }
    // Split as what is typed is: a term is in the file exactly when it is in one of these words
    const words = new Set(splitWords(buffer.toString('utf8').toLowerCase()))
    return `\n${[...words].join('\n')}\n`
  } catch {
    return null
  }
}
