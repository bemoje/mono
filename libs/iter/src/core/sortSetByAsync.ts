import type { AsyncSortOptions } from '../internal/AsyncSortOptions'
import type { RankOf } from '../internal/RankOf'
import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The values ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortSetByAsync<T, const Options extends AsyncSortOptions = AsyncSortOptions>(
  set: ReadonlySet<T>,
  rank: (value: T, key: T, set: ReadonlySet<T>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Set<T>> {
  const values = await sortArrayByAsync(
    Array.from(set),
    (value) => {
      return rank(value, value, set)
    },
    options
  )
  return new Set(values)
}
