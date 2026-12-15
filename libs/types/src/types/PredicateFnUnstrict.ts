/**
 * A predicate function that accepts the given arguments followed by any number of others.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PredicateFnUnstrict<Args extends any[] = any[]> = (...args: [...Args, ...any[]]) => boolean | void
