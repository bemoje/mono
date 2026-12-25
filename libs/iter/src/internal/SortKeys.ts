import type { SortKey } from './SortKey'

/** The keys of `sortBy`, at least one. A later key orders the values that the earlier ones rank the same. */
export type SortKeys<Args extends unknown[]> = [SortKey<Args>, ...SortKey<Args>[]]
