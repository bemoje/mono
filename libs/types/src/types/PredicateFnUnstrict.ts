import type { Any } from './Any'

/**
 * A predicate function that accepts the given arguments followed by any number of others.
 */
export type PredicateFnUnstrict<Args extends Any[] = Any[]> = (...args: [...Args, ...Any[]]) => boolean | void
