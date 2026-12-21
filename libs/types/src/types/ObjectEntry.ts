/**
 * An element of Object.entries(o) as a type.
 */
export type ObjectEntry<T> = { [K in keyof T & string]: [K, T[K]] }[keyof T & string]
