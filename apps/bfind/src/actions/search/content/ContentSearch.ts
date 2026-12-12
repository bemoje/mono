import type { ContentTerm } from './contentTerms'
import { TextCache } from './TextCache'
import { limitAsync } from 'es-toolkit/promise/limitAsync'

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

/** What is known of a term: of the files searched for it, those that have it and those that do not. */
type KnownTerm = { term: ContentTerm; matched: Set<string>; missed: Set<string> }

/**
 * Searches the contents of files for terms in the background: `start` returns the progress at once, which grows as
 * files are read, and `onProgress` is called as it does. A file matches when its text has every term; without terms,
 * every file does, unread. The text of a file read is kept, so a file read before is searched again at once. What a
 * search finds of a term is kept for the next one: a file is not searched again for a term that stays, as when
 * another is typed, nor for one that only narrows a term it did not have, as when more of it is typed. Of a term
 * that the next search does not have, nothing is kept. A file larger than `maxMB` megabytes is not searched.
 */
export class ContentSearch {
  private readonly texts: TextCache
  private readonly onProgress: () => void
  /** Each search has a number: one that is not the last stops. */
  private current = 0
  /** What the search before this one knew of its terms. */
  private last: KnownTerm[] = []
  private readonly read = limitAsync(async (fspath: string, search: number): Promise<string | null> => {
    return this.isStopped(search) ? null : await this.texts.read(fspath)
  }, CONCURRENCY)

  constructor(maxMB: number, onProgress: () => void) {
    this.texts = new TextCache(maxMB)
    this.onProgress = onProgress
  }

  /** Searches the files of the paths for the terms, and stops the search before it. */
  start(paths: string[], terms: ContentTerm[]): ContentSearchProgress {
    const search = ++this.current
    const known = knownOf(terms, this.last)
    this.last = known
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

    const unread: string[] = []
    for (const fspath of paths) {
      const isMatch = this.matchWithoutReading(fspath, known)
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
        const text = await this.read(fspath, search)
        if (this.isStopped(search)) {
          return
        }
        countSearched(fspath, text !== null && findAndRemember(fspath, text, known))
        if (Date.now() - reported >= PROGRESS_MS) {
          reported = Date.now()
          this.onProgress()
        }
      })
    ).then(() => {
      if (!this.isStopped(search)) {
        progress.done = true
        this.onProgress()
      }
    })
    return progress
  }

  /** Stops the search that goes on: its progress grows no more, and `onProgress` is not called for it. */
  stop(): void {
    this.current++
  }

  private isStopped(search: number): boolean {
    return search !== this.current
  }

  /** Whether a file has every term, or nothing for a file that must be read first. */
  private matchWithoutReading(fspath: string, known: KnownTerm[]): boolean | undefined {
    if (this.texts.isUnsearchable(fspath)) {
      return false
    }
    const text = this.texts.textOf(fspath)
    return text === undefined ? knownMatch(fspath, known) : findAndRemember(fspath, text, known)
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
