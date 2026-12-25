/**
 * What a key of `sortBy` with no method ranks a value by: compared by its string, as `toSorted` does with no
 * comparator. An object is none: its string says nothing of it.
 */
export type Sortable = string | number | bigint | boolean | Date | null | undefined
