import type { Pair } from './Pair'

/** How a kind of collection opens to pairs, and how pairs close to a new one of it. */
export type Kind = {
  /** 'an array', 'a Map', 'a Set', 'a plain object': for a message. */
  readonly word: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the collection is of the kind it was found to be
  readonly pairs: (collection: any) => Iterable<Pair>
  readonly of: (pairs: Iterable<Pair>) => unknown
}
