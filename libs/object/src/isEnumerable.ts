/**
 * Whether the object has the property as its own and it is enumerable. Works for an object without a prototype.
 */
export function isEnumerable(object: object, key: PropertyKey): boolean {
  return Object.prototype.propertyIsEnumerable.call(object, key)
}
