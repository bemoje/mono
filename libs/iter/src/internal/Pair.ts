/** A key and its value, as the table of kinds opens a collection: the value of a Set is its own key. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the overloads of the public functions hold the types
export type Pair = readonly [key: any, value: any]
