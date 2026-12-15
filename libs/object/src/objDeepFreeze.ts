/**
 * Deep freezes an object.
 *
 * Note: Deep recursion may cause stack overflow for very deeply nested objects.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function objDeepFreeze(o: Record<PropertyKey, any>): Record<PropertyKey, any> {
  for (const key of Reflect.ownKeys(o)) {
    const value = o[key]
    if ((value && typeof value === 'object') || typeof value === 'function') {
      objDeepFreeze(value)
    }
  }
  return Object.freeze(o)
}
