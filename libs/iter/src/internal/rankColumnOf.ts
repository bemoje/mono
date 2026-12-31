import type { RankColumn } from './RankColumn'
import type { SortOrder } from '../types/SortOrder'
import { compareDigitRuns } from './compareDigitRuns'
import { compareUndefinedLast } from './compareUndefinedLast'
import { compareValues } from './compareValues'
import { digitRunsOf } from './digitRunsOf'

// How the ranks of one method compare: each is prepared once, then two
// prepared ranks are compared. A rank that is prepared as `undefined` comes
// after the others, whatever the direction.
type RankMethod<Prepared> = {
  readonly prepare: (rank: unknown) => Prepared | undefined
  readonly compare: (a: Prepared, b: Prepared) => number
}

/**
 * How the values at two positions compare by the ranks that one sort key gave them, as the order of the key says:
 * with no method, by their strings. A rank that is `undefined` comes last by every method, and by the numeric one
 * a `NaN` and an invalid Date too.
 */
export function rankColumnOf(ranks: readonly unknown[], order: SortOrder = {}): RankColumn {
  const direction = order.descending ? -1 : 1
  if (order.numeric) {
    return columnOf(ranks, BY_VALUE, direction)
  }
  if (order.locale) {
    return columnOf(
      ranks,
      byLocale(order.locale === true ? undefined : order.locale, { isNatural: !!order.natural }),
      direction
    )
  }
  return order.natural ? columnOf(ranks, BY_DIGIT_RUNS, direction) : columnOf(ranks, BY_STRING, direction)
}

function columnOf<Prepared>(
  ranks: readonly unknown[],
  { prepare, compare }: RankMethod<Prepared>,
  direction: 1 | -1
): RankColumn {
  const prepared = ranks.map((rank) => {
    return prepare(rank)
  })
  return (a, b) => {
    return compareUndefinedLast(prepared[a], prepared[b], (rankOfA, rankOfB) => {
      return direction * compare(rankOfA, rankOfB)
    })
  }
}

const textOf = (rank: unknown): string | undefined => {
  return rank === undefined ? undefined : String(rank)
}

// As `Array.prototype.toSorted` with no comparator: by the code units of the
// strings
const BY_STRING: Readonly<RankMethod<string>> = { prepare: textOf, compare: compareValues }

const BY_VALUE: Readonly<RankMethod<number | bigint>> = {
  prepare: (rank) => {
    const value = rank instanceof Date ? rank.getTime() : rank
    return Number.isNaN(value) ? undefined : (value as number | bigint | undefined)
  },
  compare: compareValues,
}

// The runs of each string are found once, not at every comparison
const BY_DIGIT_RUNS: Readonly<RankMethod<string[]>> = {
  prepare: (rank) => {
    return rank === undefined ? undefined : digitRunsOf(String(rank))
  },
  compare: compareDigitRuns,
}

function byLocale(locale: string | undefined, { isNatural }: { isNatural: boolean }): RankMethod<string> {
  const collator = new Intl.Collator(locale, { numeric: isNatural })
  return { prepare: textOf, compare: collator.compare }
}
