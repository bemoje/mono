/**
 * Any value but `undefined`: `null` too. Refuses what may be `undefined`, as `unknown` and `void`.
 */
export type NotUndefined = NonNullable<unknown> | null
