import type { ContentTerm } from './contentTerms'
import { TextCache } from './TextCache'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { runWithTimeLimit } from '../../../util/runWithTimeLimit'

/** How many files are read at once. */
const CONCURRENCY = 16

/** How often, at most, `onProgress` is called while files are searched. */
const PROGRESS_MS = 50

/** How long files are searched without a break. In a break, a stop is heard of, and the files read meanwhile. */
const SLICE_MS = 20

/** How long the files read are gathered before they are searched, so that a slice has many. */
const GATHER_MS = 5

/** The search of a file that takes longer than this is given up: a regex that backtracks may take minutes. */
const FILE_LIMIT_MS = 200

/** How far a search of the contents of files has come. */
export type ContentSearchProgress = {
  /** the paths whose files have every term, in the order they were found */
  matches: string[]
  /** how many of the files are searched */
  searched: number
  /** how many of those were given up, and do not match: a regex took too long in them */
  tooSlow: number
  total: number
  done: boolean
}

/** What is known of a term: of the files searched for it, those that have it, that do not, and that took too long. */
type KnownTerm = { term: ContentTerm; matched: Set<string>; missed: Set<string>; tooSlow: Set<string> }

/** What the search of a file came to. */
type Outcome = 'match' | 'miss' | 'tooSlow'

/** A file whose text is there, as it waits to be searched. */
type ReadyFile = { fspath: string; text: string }

/** A search as it goes on. */
type Run = {
  /** its number: it is stopped when it is not the last */
  search: number
  known: KnownTerm[]
  progress: ContentSearchProgress
  /** the files that wait to be searched, from `next` on: those before it are searched */
  ready: ReadyFile[]
  next: number
  /** how many files are still being read */
  reading: number
  isSliceScheduled: boolean
  /** when `onProgress` was last called */
  reported: number
}

/**
 * Searches the contents of files for terms in the background: `start` returns the progress at once, which grows as
 * files are read and searched, and `onProgress` is called as it does. A file matches when its text has every term;
 * without terms, every file does, unread. The text of a file read is kept, so a file read before is searched again
 * without reading it. What a search finds of a term is kept for the next one: a file is not searched again for a
 * term that stays, as when another is typed, nor for one that only narrows a term it did not have, as when more of
 * it is typed. Of a term that the next search does not have, nothing is kept.
 *
 * The files are searched a slice of time at a go, so that a stop is heard of in between. A file larger than `maxMB`
 * megabytes is not searched, and one whose search takes longer than `fileLimitMs` is given up.
 */
export class ContentSearch {
  private readonly texts: TextCache
  private readonly onProgress: () => void
  private readonly fileLimitMs: number
  /** Each search has a number: one that is not the last stops. */
  private current = 0
  /** What the search before this one knew of its terms. */
  private last: KnownTerm[] = []
  private readonly read = limitAsync(async (fspath: string, search: number): Promise<string | null> => {
    return this.isStopped(search) ? null : await this.texts.read(fspath)
  }, CONCURRENCY)

  constructor(maxMB: number, onProgress: () => void, fileLimitMs = FILE_LIMIT_MS) {
    this.texts = new TextCache(maxMB)
    this.onProgress = onProgress
    this.fileLimitMs = fileLimitMs
  }

  /**
   * Searches the files of the paths for the terms, and stops the search before it. What takes no longer than a slice
   * is in the progress as it returns.
   */
  start(paths: string[], terms: ContentTerm[]): ContentSearchProgress {
    const search = ++this.current
    const known = knownOf(terms, this.last)
    this.last = known
    if (!terms.length) {
      return { matches: [...paths], searched: paths.length, tooSlow: 0, total: paths.length, done: true }
    }
    const progress: ContentSearchProgress = {
      matches: [],
      searched: 0,
      tooSlow: 0,
      total: paths.length,
      done: false,
    }
    const run: Run = {
      search,
      known,
      progress,
      ready: [],
      next: 0,
      reading: 0,
      isSliceScheduled: false,
      reported: Date.now(),
    }
    const unread = this.startWithoutReading(run, paths)
    run.reading = unread.length
    this.searchSlice(run)
    progress.done = isFinished(run)
    if (progress.done) {
      return progress
    }
    if (run.next < run.ready.length) {
      this.scheduleSlice(run, 0)
    }
    for (const fspath of unread) {
      void this.read(fspath, search).then((text) => {
        return this.takeRead(run, fspath, text)
      })
    }
    return progress
  }

  /** Stops the search that goes on: its progress grows no more, and `onProgress` is not called for it. */
  stop(): void {
    this.current++
  }

  private isStopped(search: number): boolean {
    return search !== this.current
  }

  /**
   * Counts the files of which enough is known, and makes ready those whose text is kept. Returns the files that must
   * be read.
   */
  private startWithoutReading(run: Run, paths: string[]): string[] {
    const unread: string[] = []
    for (const fspath of paths) {
      const outcome = this.texts.isUnsearchable(fspath) ? 'miss' : knownOutcome(fspath, run.known)
      const text = this.texts.textOf(fspath)
      if (outcome) {
        count(run.progress, fspath, outcome)
      } else if (text === undefined) {
        unread.push(fspath)
      } else {
        run.ready.push({ fspath, text })
      }
    }
    return unread
  }

  /** A file that was read is counted when it is not searched, and made ready when it is. */
  private takeRead(run: Run, fspath: string, text: string | null): void {
    if (this.isStopped(run.search)) {
      return
    }
    run.reading--
    if (text === null) {
      count(run.progress, fspath, 'miss')
    } else {
      run.ready.push({ fspath, text })
    }
    this.scheduleSlice(run, GATHER_MS)
  }

  /**
   * Searches a slice after the milliseconds, unless one is to come already, and tells how far the search is. It goes
   * on so while files are ready.
   */
  private scheduleSlice(run: Run, afterMs: number): void {
    if (run.isSliceScheduled) {
      return
    }
    run.isSliceScheduled = true
    setTimeout(() => {
      run.isSliceScheduled = false
      if (this.isStopped(run.search)) {
        return
      }
      this.searchSlice(run)
      if (run.next < run.ready.length) {
        this.scheduleSlice(run, 0)
      }
      this.tellProgress(run)
    }, afterMs)
  }

  /** Searches the files that are ready for a slice of time, and counts what each came to. */
  private searchSlice(run: Run): void {
    if (run.next === run.ready.length) {
      return
    }
    const { outcomes, givenUp } = searchForSlice(run, this.fileLimitMs)
    for (const outcome of outcomes) {
      count(run.progress, run.ready[run.next].fspath, outcome)
      run.next++
    }
    if (givenUp) {
      rememberTooSlow(givenUp.fspath, run.known)
      count(run.progress, givenUp.fspath, 'tooSlow')
      run.next++
    }
    // The texts of the files searched are let go of
    if (run.next === run.ready.length) {
      run.ready = []
      run.next = 0
    }
  }

  /** Calls `onProgress` when the search is done, or was not told of for a while. */
  private tellProgress(run: Run): void {
    run.progress.done = isFinished(run)
    const isDue = Date.now() - run.reported >= PROGRESS_MS
    if (run.progress.done || isDue) {
      run.reported = Date.now()
      this.onProgress()
    }
  }
}

function isFinished(run: Run): boolean {
  return run.reading === 0 && run.next === run.ready.length
}

function count(progress: ContentSearchProgress, fspath: string, outcome: Outcome): void {
  progress.searched++
  if (outcome === 'match') {
    progress.matches.push(fspath)
  }
  if (outcome === 'tooSlow') {
    progress.tooSlow++
  }
}

/**
 * Searches the files that are ready, from the next on, until a slice of time is over: the outcomes of those it
 * searched to the end, in their order. When the search of a file takes longer than the limit, it is stopped in it,
 * and that file is the one given up.
 */
function searchForSlice(run: Run, fileLimitMs: number): { outcomes: Outcome[]; givenUp?: ReadyFile } {
  const { ready, known, next } = run
  const outcomes: Outcome[] = []
  // The index of the file whose search started last
  const started = { index: -1, at: Date.now() }
  const isInTime = runWithTimeLimit(() => {
    for (let index = next; index < ready.length && Date.now() - started.at < SLICE_MS; index++) {
      started.index = index
      outcomes.push(findAndRemember(ready[index], known))
    }
  }, SLICE_MS + fileLimitMs)
  // It may be stopped between two files too: it is in a file when the one started last has no outcome
  const stoppedAt = next + outcomes.length
  const isStoppedInFile = !isInTime && started.index === stoppedAt
  return { outcomes, givenUp: isStoppedInFile ? ready[stoppedAt] : undefined }
}

/** The file is too slow for the term it was being searched for: the first that it is not known to have or not. */
function rememberTooSlow(fspath: string, known: KnownTerm[]): void {
  const slow = known.find(({ matched, missed }) => {
    return !matched.has(fspath) && !missed.has(fspath)
  })
  slow?.tooSlow.add(fspath)
}

/**
 * What a search knows of its terms as it starts, from what the search before it knew of its own: of a term that
 * both have, all of it, and of a term that narrows one of the search before, the files that did not have that one.
 */
function knownOf(terms: ContentTerm[], before: KnownTerm[]): KnownTerm[] {
  const byRegex = new Map<string, KnownTerm>()
  for (const term of terms) {
    // With its flags: the same pattern finds other files when the case counts
    const regex = String(term.regex)
    // A term that is given twice is one
    const same =
      byRegex.get(regex) ??
      before.find((known) => {
        return String(known.term.regex) === regex
      })
    byRegex.set(
      regex,
      same ?? { term, matched: new Set(), missed: missedByNarrowed(term, before), tooSlow: new Set() }
    )
  }
  return [...byRegex.values()]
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
 * Whether a file that has the term has `wider` too: both are plain text, and `wider` finds each of the alternatives
 * of the term. As `usem` is wider than `useme`. Of a regex with operators it cannot be known, and a term in any
 * case is in files that one which matches the case is not in.
 */
function narrows(term: ContentTerm, wider: ContentTerm): boolean {
  const findsMoreCases = term.regex.ignoreCase && !wider.regex.ignoreCase
  if (!term.alternatives || !wider.alternatives || findsMoreCases) {
    return false
  }
  return term.alternatives.every((alternative) => {
    return wider.regex.test(alternative)
  })
}

/** What the search of a file comes to, when what is known of the terms says it without its text. */
function knownOutcome(fspath: string, known: KnownTerm[]): Outcome | undefined {
  const isMissed = known.some(({ missed }) => {
    return missed.has(fspath)
  })
  if (isMissed) {
    return 'miss'
  }
  const isTooSlow = known.some(({ tooSlow }) => {
    return tooSlow.has(fspath)
  })
  if (isTooSlow) {
    return 'tooSlow'
  }
  const isMatched = known.every(({ matched }) => {
    return matched.has(fspath)
  })
  return isMatched ? 'match' : undefined
}

/**
 * Whether the text of a file has every term: it is searched for each that the file is not known to have, until one
 * is not in it. What is found is added to what is known of the term.
 */
function findAndRemember({ fspath, text }: ReadyFile, known: KnownTerm[]): Outcome {
  const hasEach = known.every(({ term, matched, missed }) => {
    if (matched.has(fspath)) {
      return true
    }
    const isFound = term.regex.test(text)
    const found = isFound ? matched : missed
    found.add(fspath)
    return isFound
  })
  return hasEach ? 'match' : 'miss'
}
