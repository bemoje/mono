/** What the iterable that a callback gives, or gives a promise of, holds: of each member of a union. */
export type ElementOf<R> = Awaited<R> extends Iterable<infer Element> ? Element : never
