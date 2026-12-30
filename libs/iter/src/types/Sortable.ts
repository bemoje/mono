/**
 * What a sort orders with no comparator, and a sort key with no method: by its string, as
 * `Array.prototype.toSorted` does. Not a number, a bigint or a Date, whose strings are in another order, and not
 * an object, whose string says nothing of it.
 */
export type Sortable = string | boolean | null | undefined
