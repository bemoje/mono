import type { ContentSearchProgress } from './content/ContentSearch'
import type { LiveIndex } from './paths/LiveIndex'
import type { SearchOptions } from './SearchOptions'
import { ThreadedContentSearch } from './content/ThreadedContentSearch'
import { alternatives } from '../../util/alternatives'
import { contentTermsOf } from './content/contentTerms'
import { regexProblem } from './content/contentTerms'
import upath from 'upath'

/** The terms of the path are searched from this many characters: fewer would find most paths. */
const MIN_PATH_CHARS = 2

/** What a search found. */
export type Found = {
  /** the terms of the path, as they were searched */
  terms: string[]
  /** the files whose path matches. Nothing when it was not searched: too little is typed, or there is no index yet */
  paths?: string[]
  /** of those, the files whose content matches, as far as they are read. Only with terms of the content */
  content?: ContentSearchProgress
  /** what is wrong with a regex of the content that is none: nothing is searched then */
  problem?: string
}

/**
 * Whether the options would find too much to search: one character of the path, or nothing typed. Without terms of
 * the path, those of the content (regexes too), a glob, extensions or types search every path.
 */
export function searchesTooMuch(options: SearchOptions): boolean {
  const terms = options.path ?? []
  if (terms.length) {
    return terms.flatMap(alternatives).join('').length < MIN_PATH_CHARS
  }
  const hasContentTerms = options.file?.length || options.regex?.length
  const isNarrowed = hasContentTerms || options.glob || options.ext?.length || options.type?.length
  return !isNarrowed
}

/**
 * A search of files, in its two steps:
 *
 * 1. The paths. The index finds the files whose path has the terms of the path, of the extensions and in the
 *    directory asked for (`createPathSearch`). It is in memory, so they are there at once.
 * 2. The contents, when there are terms of the content (`-f`, or `-x` for regexes). The files of step 1 are read
 *    and searched in a thread of its own, and those that have the terms are the matches (`ThreadedContentSearch`).
 *    `onProgress` is called as they are found.
 *
 * A search stops the one before it. A file larger than `maxContentMB` megabytes is not read. The thread lives until
 * `close`, and the process with it.
 */
export class Search {
  private readonly index: LiveIndex
  private readonly contentSearch: ThreadedContentSearch

  constructor(index: LiveIndex, maxContentMB: number, onProgress: () => void) {
    this.index = index
    this.contentSearch = new ThreadedContentSearch(maxContentMB, onProgress)
  }

  /** What the options find, as far as it is known at once: the contents are searched after it returns. */
  find(options: SearchOptions): Found {
    this.contentSearch.stop()
    // The paths have forward slashes: a term may be written with either
    const terms = (options.path ?? []).map((term) => {
      return upath.toUnix(term)
    })
    const problem = regexProblem(options)
    if (problem) {
      return { terms, problem }
    }
    const paths = searchesTooMuch(options) ? undefined : this.index.search({ ...options, path: terms })
    if (!paths) {
      return { terms }
    }
    const contentTerms = contentTermsOf(options)
    const content = contentTerms.length ? this.contentSearch.start(paths, contentTerms) : undefined
    return { terms, paths, content }
  }

  /** Stops the search of the contents that goes on, and ends its thread. */
  close(): void {
    this.contentSearch.close()
  }
}
