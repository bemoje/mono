import type { AsyncSortOptions } from '../types/AsyncSortOptions'
import type { NoMethod } from '../internal/NoMethod'
import type { RankOf } from '../types/RankOf'
import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The values in an array, ordered by what the selector gives, awaited once for each. The ranks are compared
 * as the options say; equal ranks keep their order.
 */
export async function sortIterableByAsync<T, const Options extends AsyncSortOptions = NoMethod>(
  iterable: Iterable<T>,
  rank: (value: T, index: number) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T[]> {
  return await sortArrayByAsync(
    Array.from(iterable),
    (value, index) => {
      return rank(value, index)
    },
    options
  )
}
