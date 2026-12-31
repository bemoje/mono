import type { ContentSearchProgress } from './content/ContentSearch'
import type { LiveIndex } from './paths/LiveIndex'
import type { SearchOptions } from './SearchOptions'
import { ThreadedContentSearch } from './content/ThreadedContentSearch'
import { basenameGlobsOf } from './paths/pathGlobs'
import { contentTermsOf } from './content/contentTerms'
import { extensionsOf } from './paths/extensionsOf'
import { pathGlobsOf } from './paths/pathGlobs'
import { placedTermOf } from './content/contentTerms'
import { regexProblem } from './content/contentTerms'
import { wantedLiteralsOf } from './paths/pathGlobs'

// Of the text of a path glob, without wildcards: fewer would find most paths
const MIN_PATH_CHARS = 2

/** What a search found. */
export type Found = {
  /** the texts that the globs wanted of the path and of the name are written with */
  pathLiterals: string[]
  /** the files whose path matches. Nothing when it was not searched: too little is typed, or there is no index yet */
  paths?: string[]
  /** of those, the files whose content matches, as far as they are read. Only with terms of the content */
  content?: ContentSearchProgress
  /** the regex whose matches the search of the content tells the places of, as written with its flags */
  placedRegex?: string
  /** what is wrong with a regex of the content that is none: nothing is searched then */
  problem?: string
}

/**
 * Whether the options would find too much to search: one character of the path, or nothing typed. Without globs
 * wanted of the path, regexes of the content or kinds of files search every path. What is ignored does not count.
 */
export function searchesTooMuch(options: SearchOptions): boolean {
  const globs = [pathGlobsOf(options), basenameGlobsOf(options)]
  const hasWanted = globs.some(({ wanted }) => {
    return wanted.length
  })
  if (hasWanted) {
    return literalsOf(options).join('').length < MIN_PATH_CHARS
  }
  const isNarrowed = options.text?.length || extensionsOf(options).wanted.length
  return !isNarrowed
}

/**
 * A search of files, in its two steps:
 *
 * 1. The paths. The index finds the files whose path has the globs of the path, of the kinds and in the
 *    directory asked for. It is in memory, so they are there at once.
 * 2. The contents, when there are regexes of the content (`-t`). The files of step 1 are read and searched in a
 *    thread of its own, and those that the regexes match are the matches.
 *
 * A search stops the one before it. The thread lives until the search is closed, and the process with it.
 */
export class Search {
  private readonly index: LiveIndex
  private readonly contentSearch: ThreadedContentSearch

  constructor(
    index: LiveIndex,
    /** a file larger than this many megabytes is not read */
    maxContentMB: number,
    /** is called as matches of the contents are found */
    onProgress: () => void
  ) {
    this.index = index
    this.contentSearch = new ThreadedContentSearch(maxContentMB, onProgress)
  }

  /** What the options find, as far as it is known at once: the contents are searched after it returns. */
  find(options: SearchOptions): Found {
    this.contentSearch.stop()
    const pathLiterals = literalsOf(options)
    const problem = regexProblem(options)
    if (problem) {
      return { pathLiterals, problem }
    }
    const paths = searchesTooMuch(options) ? undefined : this.index.search(options)
    if (!paths) {
      return { pathLiterals }
    }
    const contentTerms = contentTermsOf(options)
    const content = contentTerms.length ? this.contentSearch.start(paths, contentTerms) : undefined
    const placed = placedTermOf(contentTerms)
    return { pathLiterals, paths, content, placedRegex: placed && String(placed.regex) }
  }

  /** Stops the search of the contents that goes on, and ends its thread. */
  close(): void {
    this.contentSearch.close()
  }
}

function literalsOf(options: SearchOptions): string[] {
  return [...wantedLiteralsOf(pathGlobsOf(options)), ...wantedLiteralsOf(basenameGlobsOf(options))]
}
