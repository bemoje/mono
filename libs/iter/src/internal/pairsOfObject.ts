/**
 * The own enumerable string-keyed pairs of an object, typed. An own `__proto__` is an own key.
 */
export function pairsOfObject<T extends object>(object: T): [keyof T & string, T[keyof T & string]][] {
  return Object.entries(object) as [keyof T & string, T[keyof T & string]][]
}
