import type { SortKey } from './SortKey'

/**
 * The keys of a sort, at least one. A later key orders the values that the earlier ones rank the same.
 * `IsAwaited`: what a key gives may be a promise.
 */
export type SortKeys<Args extends unknown[], IsAwaited extends boolean = false> = [
  SortKey<Args, IsAwaited>,
  ...SortKey<Args, IsAwaited>[],
]
