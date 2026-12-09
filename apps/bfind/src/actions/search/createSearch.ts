import type { ContentSearchProgress } from './content/createContentSearch'
import type { LiveIndex } from './paths/LiveIndex'
import type { SearchOptions } from './SearchOptions'
import { alternatives } from '../../util/alternatives'
import { createContentSearch } from './content/createContentSearch'
import upath from 'upath'

/** What a search found. */
export type Found = {
  /** the terms of the path, as they were searched */
  terms: string[]
  /** the files whose path matches. Nothing when it was not searched: too little is typed, or there is no index yet */
  paths?: string[]
  /** of those, the files whose content matches, as far as they are read. Only with terms of the content */
  content?: ContentSearchProgress
}

/**
 * Whether the options would find too much to search: one character of the path, or nothing typed. Without terms of
 * the path, those of the content, a glob, extensions or types search every path.
 */
export function searchesTooMuch(o: SearchOptions): boolean {
  const terms = o.path ?? []
  const narrowed = o.file?.length || o.glob || o.ext?.length || o.type?.length
  return terms.length ? terms.flatMap(alternatives).join('').length < 2 : !narrowed
}

/**
 * A search of files, in its two steps:
 *
 * 1. The paths. The index finds the files whose path has the terms of the path, of the extensions and in the
 *    directory asked for (`createPathSearch`). It is in memory, so they are there at once.
 * 2. The contents, when there are terms of the content (`-f`). The files of step 1 are read in the background, and
 *    those that have the terms are the matches (`createContentSearch`). `onProgress` is called as they are found.
 *
 * A search stops the reading of the one before it.
 */
export function createSearch(
  index: LiveIndex,
  onProgress: () => void
): { find: (o: SearchOptions) => Found; stop: () => void } {
  const contentSearch = createContentSearch(onProgress)
  return {
    find(o) {
      contentSearch.stop()
      // The paths have forward slashes: a term may be written with either
      const terms = (o.path ?? []).map((term) => upath.toUnix(term))
      if (searchesTooMuch(o)) {
        return { terms }
      }
      const paths = index.search({ ...o, path: terms })
      if (!paths) {
        return { terms }
      }
      return { terms, paths, content: o.file?.length ? contentSearch.start(paths, o.file) : undefined }
    },
    stop: () => contentSearch.stop(),
  }
}
