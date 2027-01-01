import { ContentSearch } from './ContentSearch'
import type { ContentSearchProgress } from './ContentSearch'
import type { ContentTerm } from './contentTerms'

/** What the thread of the search is asked: to search, which stops the search before it, or only to stop. */
export type ContentSearchRequest =
  | { type: 'start'; search: number; maxMB: number; paths: readonly string[]; terms: readonly ContentTerm[] }
  | { type: 'stop' }

/**
 * How far the search of the number has come: the matches are those found since it was last told of, and the places
 * are theirs.
 */
export type ContentSearchReport = { search: number } & Pick<
  ContentSearchProgress,
  'matches' | 'places' | 'searched' | 'tooSlow' | 'done'
>

// The thread that asks, as the thread of the search has it: the port to it
type AskingThread = {
  postMessage: (report: ContentSearchReport) => void
  on: (event: 'message', listener: (request: ContentSearchRequest) => void) => unknown
}

/**
 * Serves a search of the contents of files to the thread that asks: what the thread of the search does. It tells of
 * each search as it starts, as it goes on and when it is done.
 */
export function serveContentSearch(asking: AskingThread): void {
  let contentSearch: ContentSearch | undefined
  // what it was made with: the texts it keeps are of the files up to that size
  let maxMB: number | undefined
  let tell = () => {}
  asking.on('message', (request) => {
    if (request.type === 'stop') {
      contentSearch?.stop()
      return
    }
    if (!contentSearch || request.maxMB !== maxMB) {
      contentSearch?.stop()
      maxMB = request.maxMB
      contentSearch = new ContentSearch(maxMB, () => {
        return tell()
      })
    }
    const progress = contentSearch.start(request.paths, request.terms)
    let told = 0
    tell = () => {
      const { matches, searched, tooSlow, done } = progress
      const found = matches.slice(told)
      const places = progress.places && placesOfMatches(found, progress.places)
      asking.postMessage({ search: request.search, matches: found, places, searched, tooSlow, done })
      told = matches.length
    }
    tell()
  })
}

function placesOfMatches(fspaths: readonly string[], places: ReadonlyMap<string, string>): Map<string, string> {
  return new Map(
    fspaths.flatMap((fspath) => {
      const place = places.get(fspath)
      return place ? [[fspath, place]] : []
    })
  )
}
