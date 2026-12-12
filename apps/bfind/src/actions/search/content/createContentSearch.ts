import type { ContentTerm } from './contentTerms'
import fs from 'node:fs/promises'
import { isBinary } from 'istextorbinary'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import upath from 'upath'

/** A megabyte, in bytes. */
const BYTES_PER_MB = 1024 * 1024

/** How many files are read at once. */
const CONCURRENCY = 16

/**
 * The texts kept of the files read have at most this many characters, which is up to twice as many bytes. Over it,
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

/** What is known of a term: of the files searched for it, those that have it and those that do not. */
type KnownTerm = { term: ContentTerm; matched: Set<string>; missed: Set<string> }

/**
 * Searches the contents of files for terms in the background: `start` returns the progress at once, which grows as
 * files are read, and calls `onProgress` as it does. A file matches when its text has every term; without terms,
 * every file does, unread. The text of a file read is kept, so a file read before is searched again at once. What a
 * search finds of a term is kept for the next one: a file is not searched again for a term that stays, as when
 * another is typed, nor for one that only narrows a term it did not have, as when more of it is typed. Of a term
 * that the next search does not have, nothing is kept. A file larger than `maxMB` megabytes is not searched.
 */
export function createContentSearch(
  maxMB: number,
  onProgress: () => void
): {
  start: (paths: string[], terms: ContentTerm[]) => ContentSearchProgress
  stop: () => void
} {
  const texts = createTextCache()
  // Each search has a number: one that is not the last stops
  let current = 0
  const isStopped = (search: number) => {
    return search !== current
  }
  const maxBytes = maxMB * BYTES_PER_MB
  const read = limitAsync(async (fspath: string, search: number): Promise<string | null> => {
    const isSkipped = isStopped(search) || texts.isUnsearchable(fspath)
    return isSkipped ? null : (texts.textOf(fspath) ?? texts.keep(fspath, await readText(fspath, maxBytes)))
  }, CONCURRENCY)
  // What the search before this one knew of its terms
  let last: KnownTerm[] = []

  return {
    start(paths, terms) {
      const search = ++current
      const known = knownOf(terms, last)
      last = known
      if (!terms.length) {
        return { matches: [...paths], searched: paths.length, total: paths.length, done: true }
      }
      const progress: ContentSearchProgress = { matches: [], searched: 0, total: paths.length, done: false }

      const countSearched = (fspath: string, isMatch: boolean) => {
        progress.searched++
        if (isMatch) {
          progress.matches.push(fspath)
        }
      }

      // Nothing for a file that must be read first
      const matchWithoutReading = (fspath: string): boolean | undefined => {
        if (texts.isUnsearchable(fspath)) {
          return false
        }
        const text = texts.textOf(fspath)
        return text === undefined ? knownMatch(fspath, known) : findAndRemember(fspath, text, known)
      }

      const unread: string[] = []
      for (const fspath of paths) {
        const isMatch = matchWithoutReading(fspath)
        if (isMatch === undefined) {
          unread.push(fspath)
        } else {
          countSearched(fspath, isMatch)
        }
      }
      progress.done = !unread.length
      if (progress.done) {
        return progress
      }
      let reported = Date.now()
      void Promise.all(
        unread.map(async (fspath) => {
          const text = await read(fspath, search)
          if (isStopped(search)) {
            return
          }
          countSearched(fspath, text !== null && findAndRemember(fspath, text, known))
          if (Date.now() - reported >= PROGRESS_MS) {
            reported = Date.now()
            onProgress()
          }
        })
      ).then(() => {
        if (!isStopped(search)) {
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
 * The texts of the files read, and the files that are not searched: too large, binary or unreadable. Over
 * `MAX_KEPT_CHARS`, the texts of the files read first are forgotten.
 */
function createTextCache(): {
  textOf: (fspath: string) => string | undefined
  isUnsearchable: (fspath: string) => boolean
  keep: (fspath: string, text: string | null) => string | null
} {
  // In the order the files were read
  const textByPath = new Map<string, string>()
  let keptChars = 0
  const unsearchable = new Set<string>()
  const forgetOldest = () => {
    for (const [oldest, oldestText] of textByPath) {
      if (keptChars <= MAX_KEPT_CHARS) {
        return
      }
      textByPath.delete(oldest)
      keptChars -= oldestText.length
    }
  }
  return {
    textOf: (fspath) => {
      return textByPath.get(fspath)
    },
    isUnsearchable: (fspath) => {
      return unsearchable.has(fspath)
    },
    keep(fspath, text) {
      if (text === null) {
        unsearchable.add(fspath)
        return null
      }
      // A file is read twice when a search that was stopped is still reading it as the next one asks for it
      const replacedChars = textByPath.get(fspath)?.length ?? 0
      textByPath.set(fspath, text)
      keptChars += text.length - replacedChars
      forgetOldest()
      return text
    },
  }
}

/**
 * What a search knows of its terms as it starts, from what the search before it knew of its own: of a term that
 * both have, all of it, and of a term that narrows one of the search before, the files that did not have that one.
 */
function knownOf(terms: ContentTerm[], before: KnownTerm[]): KnownTerm[] {
  const bySource = new Map<string, KnownTerm>()
  for (const term of terms) {
    const { source } = term.regex
    // A term that is given twice is one
    const same =
      bySource.get(source) ??
      before.find((known) => {
        return known.term.regex.source === source
      })
    bySource.set(source, same ?? { term, matched: new Set(), missed: missedByNarrowed(term, before) })
  }
  return [...bySource.values()]
}

/** The files that cannot have a term: those that did not have a term that it narrows. */
function missedByNarrowed(term: ContentTerm, before: KnownTerm[]): Set<string> {
  const narrowed = before.filter((known) => {
    return narrows(term, known.term)
  })
  return new Set(
    narrowed.flatMap(({ missed }) => {
      return [...missed]
    })
  )
}

/**
 * Whether a file that has the term has `wider` too: neither is written as a regex, and `wider` finds each of the
 * alternatives of the term. As `usem` is wider than `useme`. Of a regex it cannot be known.
 */
function narrows(term: ContentTerm, wider: ContentTerm): boolean {
  if (!term.alternatives || !wider.alternatives) {
    return false
  }
  return term.alternatives.every((alternative) => {
    return wider.regex.test(alternative)
  })
}

/** Whether a file has every term, when what is known of them says it without its text. */
function knownMatch(fspath: string, known: KnownTerm[]): boolean | undefined {
  const isMissed = known.some(({ missed }) => {
    return missed.has(fspath)
  })
  if (isMissed) {
    return false
  }
  const isMatched = known.every(({ matched }) => {
    return matched.has(fspath)
  })
  return isMatched ? true : undefined
}

/**
 * Whether the text of a file has every term: as what is known of them says it, or else searched for each that the
 * file is not known to have, until one is not in it. What is found is added to what is known of the term.
 */
function findAndRemember(fspath: string, text: string, known: KnownTerm[]): boolean {
  const findEach = () => {
    return known.every(({ term, matched, missed }) => {
      if (matched.has(fspath)) {
        return true
      }
      const isFound = term.regex.test(text)
      const found = isFound ? matched : missed
      found.add(fspath)
      return isFound
    })
  }
  return knownMatch(fspath, known) ?? findEach()
}

/** The text of a file, or null for one that is too large, binary or unreadable. */
async function readText(fspath: string, maxBytes: number): Promise<string | null> {
  try {
    // An extension that is known to be binary is not read; one that is not known is
    const isKnownBinary = isBinary(upath.basename(fspath))
    if (isKnownBinary || (await fs.stat(fspath)).size > maxBytes) {
      return null
    }
    const buffer = await fs.readFile(fspath)
    const hasZeroByte = buffer.subarray(0, BYTES_LOOKED_AT_FOR_TEXT).includes(0)
    return hasZeroByte ? null : buffer.toString('utf8')
  } catch {
    return null
  }
}
