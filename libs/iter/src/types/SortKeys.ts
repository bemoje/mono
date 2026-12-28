import type { SortKey } from './SortKey'

/**
 * The keys of `sortBy`, at least one. A later key orders the values that the earlier ones rank the same. `IsAwaited`:
 * see `SortKey`.
 */
export type SortKeys<Args extends unknown[], IsAwaited extends boolean = false> = [
  SortKey<Args, IsAwaited>,
  ...SortKey<Args, IsAwaited>[],
]
