/** An object with the keys of `T`, but the symbol keys, each with a value `V`. An optional key stays optional. */
export type WithValues<T, V> = { -readonly [K in keyof T as Exclude<K, symbol>]: V }
