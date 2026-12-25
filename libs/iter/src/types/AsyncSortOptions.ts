import type { SortOrder } from './SortOrder'

/** The options of `sortByAsync`: how the ranks are ordered (`SortOrder`), and how many selectors run at once. */
export type AsyncSortOptions = SortOrder & { concurrency?: number }
