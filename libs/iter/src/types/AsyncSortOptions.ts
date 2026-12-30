import type { SortOrder } from './SortOrder'

/** The options of a sort by an awaited selector: how the ranks are ordered, and how many selectors run at once. */
export type AsyncSortOptions = SortOrder & { concurrency?: number }
