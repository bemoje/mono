/**
 * What an object is when any of its entries may be missing: each named key is optional. A type that an empty object fits
 * is as it was, so a record stays a record, with no `undefined` in its values.
 */
export type Subset<T> = T extends unknown ? (Record<never, never> extends T ? T : Partial<T>) : never
