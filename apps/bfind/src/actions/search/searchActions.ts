import type { SearchOptions } from './SearchOptions'

/** What is done with the files found, as the options of a search say it. */
export type SearchActions = Pick<SearchOptions, 'open' | 'pipe' | 'clip'>

/** Whether anything is said to be done with the files found. */
export function hasActions({ open, pipe, clip }: SearchActions): boolean {
  return open !== undefined || !!pipe || !!clip
}
