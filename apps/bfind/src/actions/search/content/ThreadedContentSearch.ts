import type { ContentSearchProgress } from './ContentSearch'
import type { ContentSearchReport } from './serveContentSearch'
import type { ContentSearchRequest } from './serveContentSearch'
import type { ContentTerm } from './contentTerms'
import { placedTermOf } from './contentTerms'
import { startContentSearchThread } from './startContentSearchThread'

/** The thread of the search, as the thread that asks has it: it posts to it, listens to it and ends it. */
export type ContentSearchThread = {
  postMessage: (request: ContentSearchRequest) => void
  on: (event: 'message', listener: (report: ContentSearchReport) => void) => unknown
  terminate: () => unknown
}

/**
 * A search of the contents of files in a thread of its own, so that this one is never held up by it: by a regex
 * that takes long, or by many files. Starting returns the progress at once, with nothing found yet: it grows as
 * the thread tells of it. The thread starts with the first search and keeps the texts of the files it read. It
 * lives until the search is closed, and the process with it.
 */
export class ThreadedContentSearch {
  private readonly maxMB: number
  private readonly onProgress: () => void
  private readonly startThread: () => ContentSearchThread
  private thread: ContentSearchThread | undefined
  // Each search has a number: one that is not the last is stopped
  private current = 0
  private progress: ContentSearchProgress | undefined

  constructor(
    /** a file larger than this many megabytes is not searched */
    maxMB: number,
    /** is called as the progress grows */
    onProgress: () => void,
    startThread: typeof startContentSearchThread = startContentSearchThread
  ) {
    this.maxMB = maxMB
    this.onProgress = onProgress
    this.startThread = startThread
  }

  /** Searches the files of the paths for the terms, and stops the search before it. */
  start(paths: readonly string[], terms: readonly ContentTerm[]): ContentSearchProgress {
    const search = ++this.current
    const places = placedTermOf(terms) ? new Map<string, string>() : undefined
    const progress = { matches: [], places, searched: 0, tooSlow: 0, total: paths.length, done: false }
    this.progress = progress
    this.openThread().postMessage({ type: 'start', search, maxMB: this.maxMB, paths, terms })
    return progress
  }

  /** Stops the search that goes on: its progress grows no more, and its caller hears no more of it. */
  stop(): void {
    this.current++
    this.thread?.postMessage({ type: 'stop' })
  }

  /** Stops the search that goes on and ends the thread. */
  close(): void {
    this.current++
    void this.thread?.terminate()
    this.thread = undefined
  }

  private openThread(): ContentSearchThread {
    if (!this.thread) {
      this.thread = this.startThread()
      this.thread.on('message', (report) => {
        return this.takeReport(report)
      })
    }
    return this.thread
  }

  private takeReport({ search, matches, places, searched, tooSlow, done }: ContentSearchReport): void {
    const { progress } = this
    if (!progress || search !== this.current) {
      return
    }
    progress.matches.push(...matches)
    for (const [fspath, place] of places ?? []) {
      progress.places?.set(fspath, place)
    }
    Object.assign(progress, { searched, tooSlow, done })
    this.onProgress()
  }
}
