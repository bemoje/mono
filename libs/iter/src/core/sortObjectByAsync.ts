import type { AsyncSortOptions } from '../internal/AsyncSortOptions'
import type { RankOf } from '../internal/RankOf'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The own string-keyed properties ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 * Keys that look like whole numbers still come first, in rising order: the language orders them so.
 */
export async function sortObjectByAsync<
  T extends object,
  const Options extends AsyncSortOptions = AsyncSortOptions,
>(
  object: T,
  rank: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T> {
  const pairs = await sortArrayByAsync(
    pairsOfObject(object),
    ([key, value]) => {
      return rank(value, key, object)
    },
    options
  )
  return objectOf(pairs) as T
}
