import type { Any } from './Any'

export type PredicateFn<Args extends Any[] = Any[]> = (...args: Args) => boolean | void
