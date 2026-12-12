import { ContentSearch } from './ContentSearch'
import type { ContentSearchProgress } from './ContentSearch'
import type { ContentTerm } from './contentTerms'

/** What the thread of the search is asked: to search, which stops the search before it, or only to stop. */
export type ContentSearchRequest =
  { type: 'start'; search: number; maxMB: number; paths: string[]; terms: ContentTerm[] } | { type: 'stop' }

/** How far the search of the number has come: the matches are those found since it was last told of. */
export type ContentSearchReport = { search: number } & Pick<
  ContentSearchProgress,
  'matches' | 'searched' | 'tooSlow' | 'done'
>

/** The thread that asks, as the thread of the search has it: `parentPort`. */
type AskingThread = {
  postMessage: (report: ContentSearchReport) => void
  on: (event: 'message', listener: (request: ContentSearchRequest) => void) => unknown
}

/**
 * Serves a search of the contents of files (`ContentSearch`) to the thread that asks: what the thread of the search
 * does (`ThreadedContentSearch` is the one that asks). It tells of each search as it starts, as it goes on and when
 * it is done.
 */
export function serveContentSearch(asking: AskingThread): void {
  let contentSearch: ContentSearch | undefined
  let tell = () => {}
  asking.on('message', (request) => {
    if (request.type === 'stop') {
      contentSearch?.stop()
      return
    }
    contentSearch ??= new ContentSearch(request.maxMB, () => {
      return tell()
    })
    const progress = contentSearch.start(request.paths, request.terms)
    let told = 0
    tell = () => {
      const { matches, searched, tooSlow, done } = progress
      asking.postMessage({ search: request.search, matches: matches.slice(told), searched, tooSlow, done })
      told = matches.length
    }
    tell()
  })
}
