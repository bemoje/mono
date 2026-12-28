/** An object as a copy of its string keys has it. */
export type WithoutSymbolKeys<T> = { [K in keyof T as Exclude<K, symbol>]: T[K] }
