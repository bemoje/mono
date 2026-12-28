import type { Subset } from './Subset'

/** An object of pairs. Which of them are there is not known, so no named key is sure to be. */
export type ObjectOfPairs<P extends readonly [unknown, unknown]> = Subset<{
  [Pair in P as KeyName<Pair[0]>]: Pair[1]
}>
type KeyName<K> = K extends PropertyKey ? K : string
