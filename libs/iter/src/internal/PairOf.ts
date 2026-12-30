import type { ElementOf } from './ElementOf'
import type { Pair } from './Pair'

/** The pairs in the iterable that a callback gives, or gives a promise of. */
export type PairOf<R> = Extract<ElementOf<R>, Pair>
