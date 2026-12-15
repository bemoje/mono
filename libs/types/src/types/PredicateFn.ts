// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PredicateFn<Args extends any[] = any[]> = (...args: Args) => boolean | void
