/** A `Matrix` that is only read: what the functions take, so also a frozen one or one made `as const`. */
export type ReadonlyMatrix = readonly (readonly number[])[]
