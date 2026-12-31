import type { ContentTerm } from './contentTerms'
import { TextCache } from './TextCache'
import { placedTermOf } from './contentTerms'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { placeAt } from './places'
import { runWithTimeLimit } from '../../../util/runWithTimeLimit'

const FILES_READ_AT_ONCE = 16

const MIN_MS_BETWEEN_PROGRESS = 50

// How long files are searched without a break. Only in a break are a stop and
// the files read meanwhile heard of
const SLICE_MS = 20

// Files read are gathered this long before a search, so that a slice has many
const GATHER_MS = 5

// A regex that backtracks may take minutes: then the file is given up
const FILE_LIMIT_MS = 200

/** How far a search of the contents of files has come. */
export type ContentSearchProgress = {
  /** the paths whose files have every term and no negated one, in the order they were found */
  matches: string[]
  /** the `line:column` of each match, by its path. Only when a term is placed */
  places?: Map<string, string>
  /** how many of the files are searched */
  searched: number
  /** how many of those were given up, and do not match: a regex took too long in them */
  tooSlow: number
  total: number
  done: boolean
}

// The files that its regex is found in and is not, whether it is negated or
// not, and where it is in those it was placed in
type KnownRegex = {
  term: ContentTerm
  matched: Set<string>
  missed: Set<string>
  tooSlow: Set<string>
  places: Map<string, string>
}

type KnownTerm = KnownRegex & { isNegated: boolean; isPlaced: boolean }

type Outcome = 'match' | 'miss' | 'tooSlow'

type ReadyFile = { fspath: string; text: string }

type RunningSearch = {
  searchNumber: number
  known: KnownTerm[]
  progress: ContentSearchProgress
  // Waiting to be searched from the next one on: those before it are done
  ready: ReadyFile[]
  next: number
  filesBeingRead: number
  isSliceScheduled: boolean
  progressToldAt: number
}

/**
 * Searches the contents of files for terms in the background: starting returns the progress at once, which grows as
 * files are read and searched. A file matches when its text has every term and no negated one; without terms, every
 * file does, unread.
 * The text of a file read is kept, so a file read before is searched again without reading it. What a search finds
 * of a term is kept for the next one: a file is not searched again for a term that stays, as when another is typed,
 * nor for one that only narrows a term it did not have, as when more of it is typed. Of a term that the next search
 * does not have, nothing is kept.
 *
 * The files are searched a slice of time at a go, so that a stop is heard of in between.
 */
export class ContentSearch {
  private readonly texts: TextCache
  private readonly onProgress: () => void
  private readonly fileLimitMs: number
  // Each search has a number: one that is not the last stops
  private current = 0
  private knownOfLastSearch: KnownTerm[] = []
  private readonly read = limitAsync(async (fspath: string, search: number): Promise<string | null> => {
    return this.isStopped(search) ? null : await this.texts.read(fspath)
  }, FILES_READ_AT_ONCE)

  constructor(
    /** a file larger than this many megabytes is not searched */
    maxMB: number,
    /** is called as the progress grows */
    onProgress: () => void,
    /** a file whose search takes longer than this is given up */
    fileLimitMs: number = FILE_LIMIT_MS
  ) {
    this.texts = new TextCache(maxMB)
    this.onProgress = onProgress
    this.fileLimitMs = fileLimitMs
  }

  /**
   * Searches the files of the paths for the terms, and stops the search before it. What takes no longer than a slice
   * is in the progress as it returns.
   */
  start(paths: readonly string[], terms: readonly ContentTerm[]): ContentSearchProgress {
    const search = ++this.current
    const known = knownOf(terms, this.knownOfLastSearch)
    this.knownOfLastSearch = known
    if (!terms.length) {
      return { matches: [...paths], searched: paths.length, tooSlow: 0, total: paths.length, done: true }
    }
    const progress: ContentSearchProgress = {
      matches: [],
      places: placedTermOf(terms) ? new Map() : undefined,
      searched: 0,
      tooSlow: 0,
      total: paths.length,
      done: false,
    }
    const run: RunningSearch = {
      searchNumber: search,
      known,
      progress,
      ready: [],
      next: 0,
      filesBeingRead: 0,
      isSliceScheduled: false,
      progressToldAt: Date.now(),
    }
    const unread = this.startWithoutReading(run, paths)
    run.filesBeingRead = unread.length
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

  /** Stops the search that goes on: its progress grows no more, and its caller hears no more of it. */
  stop(): void {
    this.current++
  }

  private isStopped(search: number): boolean {
    return search !== this.current
  }

  // Returns the files that must be read: the others are counted or made ready
  private startWithoutReading(run: RunningSearch, paths: readonly string[]): string[] {
    const unread: string[] = []
    for (const fspath of paths) {
      const outcome = this.texts.isUnsearchable(fspath) ? 'miss' : knownOutcome(fspath, run.known)
      const text = this.texts.textOf(fspath)
      if (outcome) {
        count(run, fspath, outcome)
      } else if (text === undefined) {
        unread.push(fspath)
      } else {
        run.ready.push({ fspath, text })
      }
    }
    return unread
  }

  private takeRead(run: RunningSearch, fspath: string, text: string | null): void {
    if (this.isStopped(run.searchNumber)) {
      return
    }
    run.filesBeingRead--
    if (text === null) {
      count(run, fspath, 'miss')
    } else {
      run.ready.push({ fspath, text })
    }
    this.scheduleSlice(run, GATHER_MS)
  }

  // At most one slice is scheduled, and they go on while files are ready
  private scheduleSlice(run: RunningSearch, afterMs: number): void {
    if (run.isSliceScheduled) {
      return
    }
    run.isSliceScheduled = true
    setTimeout(() => {
      run.isSliceScheduled = false
      if (this.isStopped(run.searchNumber)) {
        return
      }
      this.searchSlice(run)
      if (run.next < run.ready.length) {
        this.scheduleSlice(run, 0)
      }
      this.tellProgress(run)
    }, afterMs)
  }

  private searchSlice(run: RunningSearch): void {
    if (run.next === run.ready.length) {
      return
    }
    const { outcomes, givenUp } = searchForSlice(run, this.fileLimitMs)
    for (const outcome of outcomes) {
      count(run, run.ready[run.next].fspath, outcome)
      run.next++
    }
    if (givenUp) {
      rememberTooSlow(givenUp.fspath, run.known)
      count(run, givenUp.fspath, 'tooSlow')
      run.next++
    }
    // The texts of the files searched are let go of
    if (run.next === run.ready.length) {
      run.ready = []
      run.next = 0
    }
  }

  private tellProgress(run: RunningSearch): void {
    run.progress.done = isFinished(run)
    const isDue = Date.now() - run.progressToldAt >= MIN_MS_BETWEEN_PROGRESS
    if (run.progress.done || isDue) {
      run.progressToldAt = Date.now()
      this.onProgress()
    }
  }
}

function isFinished(run: RunningSearch): boolean {
  return run.filesBeingRead === 0 && run.next === run.ready.length
}

function count({ progress, known }: RunningSearch, fspath: string, outcome: Outcome): void {
  progress.searched++
  if (outcome === 'match') {
    progress.matches.push(fspath)
    notePlace(progress, known, fspath)
  }
  if (outcome === 'tooSlow') {
    progress.tooSlow++
  }
}

function notePlace({ places }: ContentSearchProgress, known: readonly KnownTerm[], fspath: string): void {
  const placed = known.find(({ isPlaced }) => {
    return isPlaced
  })
  const place = placed?.places.get(fspath)
  if (place) {
    places?.set(fspath, place)
  }
}

// Returns the outcomes of the files searched to the end, in their order. A file
// whose search takes longer than the limit is stopped in it and given up
function searchForSlice(run: RunningSearch, fileLimitMs: number): { outcomes: Outcome[]; givenUp?: ReadyFile } {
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
  // It may be stopped between two files too: it is in a file when the one
  // started last has no outcome
  const stoppedAt = next + outcomes.length
  const isStoppedInFile = !isInTime && started.index === stoppedAt
  return { outcomes, givenUp: isStoppedInFile ? ready[stoppedAt] : undefined }
}

// It was being searched for the first term not yet known to be in it or not
function rememberTooSlow(fspath: string, known: readonly KnownTerm[]): void {
  const slow = known.find((term) => {
    return !isSearchedIn(term, fspath)
  })
  slow?.tooSlow.add(fspath)
}

// A regex of the search before keeps all that is known of it, and one that
// narrows such a regex starts with the files that did not have that one
function knownOf(terms: readonly ContentTerm[], before: readonly KnownTerm[]): KnownTerm[] {
  const byTerm = new Map<string, KnownTerm>()
  for (const term of terms) {
    // With its flags: the same pattern finds other files when the case counts
    const regex = String(term.regex)
    const isNegated = !!term.isNegated
    const key = `${isNegated}${regex}`
    // A term that is given twice is one
    if (byTerm.has(key)) {
      continue
    }
    const same = before.find((known) => {
      return String(known.term.regex) === regex
    })
    const known = same ?? {
      term,
      matched: new Set<string>(),
      missed: missedByNarrowed(term, before),
      tooSlow: new Set<string>(),
      places: new Map<string, string>(),
    }
    const isPlaced = !!term.isPlaced
    // The places of a term that is not placed are not kept
    const places = isPlaced ? known.places : new Map<string, string>()
    byTerm.set(key, { ...known, places, isNegated, isPlaced })
  }
  return [...byTerm.values()]
}

function missedByNarrowed(term: ContentTerm, before: readonly KnownTerm[]): Set<string> {
  const narrowed = before.filter((known) => {
    return narrows(term, known.term)
  })
  return new Set(
    narrowed.flatMap(({ missed }) => {
      return [...missed]
    })
  )
}

// Whether a file that has the term has the wider one too, as one with useme has
// usem. Both must be plain text: of a regex with operators it cannot be known.
// A term in any case is in files that one which matches the case is not in
function narrows(term: ContentTerm, wider: ContentTerm): boolean {
  const findsMoreCases = term.regex.ignoreCase && !wider.regex.ignoreCase
  if (!term.alternatives || !wider.alternatives || findsMoreCases) {
    return false
  }
  return term.alternatives.every((alternative) => {
    return wider.regex.test(alternative)
  })
}

// Undefined when only the text of the file can tell
function knownOutcome(fspath: string, known: readonly KnownTerm[]): Outcome | undefined {
  const isMissed = known.some(({ isNegated, matched, missed }) => {
    return (isNegated ? matched : missed).has(fspath)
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
  const isMatched = known.every((term) => {
    return isSearchedIn(term, fspath) && (term.isNegated ? term.missed : term.matched).has(fspath)
  })
  return isMatched ? 'match' : undefined
}

// Whether all that is asked of the term in the file is known: of a placed one,
// also where it is
function isSearchedIn({ isPlaced, matched, missed, places }: KnownTerm, fspath: string): boolean {
  return missed.has(fspath) || (matched.has(fspath) && (!isPlaced || places.has(fspath)))
}

function findAndRemember(file: ReadyFile, known: readonly KnownTerm[]): Outcome {
  const passesEach = known.every((term) => {
    const { isNegated, matched, missed } = term
    const isFound = isSearchedIn(term, file.fspath) ? !missed.has(file.fspath) : findIn(term, file)
    const found = isFound ? matched : missed
    found.add(file.fspath)
    return isFound !== isNegated
  })
  return passesEach ? 'match' : 'miss'
}

// The regex of a placed term is run once all the same: what finds it says where
function findIn({ term, isPlaced, places }: KnownTerm, { fspath, text }: ReadyFile): boolean {
  if (!isPlaced) {
    return term.regex.test(text)
  }
  const match = term.regex.exec(text)
  if (match) {
    places.set(fspath, placeAt(text, match.index))
  }
  return !!match
}
