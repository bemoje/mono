import type { ElementOf } from './ElementOf'
import type { Pair } from './Pair'

/** As `ElementOf`, for a callback that gives pairs. */
export type PairOf<R> = Extract<ElementOf<R>, Pair>
