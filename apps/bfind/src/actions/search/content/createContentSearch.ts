import { alternatives } from '../../../util/alternatives'
import fs from 'node:fs/promises'
import { limitAsync } from 'es-toolkit'
import { splitWords } from '../../../util/splitWords'

/** A file larger than this is not searched: most often it is no text, or made by a program. */
const MAX_BYTES = 1_000_000

/** How many files are read at once. */
const CONCURRENCY = 16

/** How often, at most, `onProgress` is called while files are read. */
const PROGRESS_MS = 50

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
 * Each file is read once, and only its words are kept, so a file read before is searched again at once.
 */
export function createContentSearch(onProgress: () => void): {
  start: (paths: string[], terms: string[]) => ContentSearchProgress
  stop: () => void
} {
  // The unique words of each file read, lower case, a line each; null for one that is not searched
  const wordsOf = new Map<string, string | null>()
  // Each search has a number: one that is not the last stops
  let current = 0
  const read = limitAsync(async (fspath: string, search: number) => {
    if (search === current && !wordsOf.has(fspath)) {
      wordsOf.set(fspath, await readWords(fspath))
    }
  }, CONCURRENCY)

  return {
    start(paths, terms) {
      const search = ++current
      // Each term is found when one of its alternatives is (`class|abstract`)
      const lowered = terms.map((term) => alternatives(term.toLowerCase())).filter((alts) => alts.length)
      const progress: ContentSearchProgress = { matches: [], searched: 0, total: paths.length, done: false }
      const check = (fspath: string) => {
        const words = wordsOf.get(fspath)
        progress.searched++
        if (words && lowered.every((alts) => alts.some((alt) => words.includes(alt)))) {
          progress.matches.push(fspath)
        }
      }
      // The files read before are searched at once
      const unread = paths.filter((fspath) => !wordsOf.has(fspath))
      paths.filter((fspath) => wordsOf.has(fspath)).forEach(check)
      progress.done = !unread.length
      if (progress.done) {
        return progress
      }
      let reported = Date.now()
      void Promise.all(
        unread.map(async (fspath) => {
          await read(fspath, search)
          if (search !== current) {
            return
          }
          check(fspath)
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

/** The unique words of a file, lower case, a line each, or null for one that is too large, binary or unreadable. */
async function readWords(fspath: string): Promise<string | null> {
  try {
    if ((await fs.stat(fspath)).size > MAX_BYTES) {
      return null
    }
    const buffer = await fs.readFile(fspath)
    // A zero byte near the start: no text
    if (buffer.subarray(0, 8000).includes(0)) {
      return null
    }
    // Split as what is typed is: a term is in the file exactly when it is in one of these words
    const words = new Set(splitWords(buffer.toString('utf8').toLowerCase()))
    return `\n${[...words].join('\n')}\n`
  } catch {
    return null
  }
}
