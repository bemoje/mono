import type { Kind } from './Kind'
import type { Pair } from './Pair'
import { iteratorOf } from './iteratorOf'
import { objectOf } from './objectOf'
import { presentEntries } from './presentEntries'

/** The kinds of collection that the public functions take. */
export const KINDS: Readonly<{ [K in 'array' | 'map' | 'set' | 'object']: Kind }> = {
  array: {
    word: 'an array',
    pairs: presentEntries,
    of: (pairs) => {
      return Array.from(pairs, valueOfPair)
    },
  },
  map: {
    word: 'a Map',
    pairs: (map: ReadonlyMap<unknown, unknown>) => {
      return map
    },
    of: (pairs) => {
      return new Map(pairs)
    },
  },
  set: {
    word: 'a Set',
    pairs: (set: ReadonlySet<unknown>) => {
      // Not `Set.prototype.entries`: a subclass may iterate in its own order
      return iteratorOf(set).map(pairOfValue)
    },
    of: (pairs) => {
      return new Set(Iterator.from(pairs).map(valueOfPair))
    },
  },
  object: {
    word: 'a plain object',
    pairs: (object: object) => {
      return Object.entries(object)
    },
    of: objectOf,
  },
}

function pairOfValue(value: unknown): Pair {
  return [value, value]
}

function valueOfPair([, value]: Pair): unknown {
  return value
}
