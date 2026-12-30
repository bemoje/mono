import { omitUndefined } from './omitUndefined'
import type { PropertyAttributes } from './types/PropertyAttributes'
import type * as example from '../examples/setPropertyAttributes.example'

/**
 * Sets the given attributes of own properties and leaves their other attributes and their value as they are. Throws a
 * TypeError, with nothing set, for a key that is not own, for `'writable'` on an accessor and for a change that a
 * property that is not configurable does not take.
 *
 * @see {@link example}
 */
export function setPropertyAttributes<T extends object>(
  object: T,
  keys: readonly PropertyKey[],
  attributes: PropertyAttributes
): T {
  const given = givenAttributes(attributes)
  for (const key of keys) {
    assertTakesAttributes(object, key, given)
  }
  for (const key of keys) {
    Object.defineProperty(object, key, given)
  }
  return object
}

// Only the attributes: a whole property descriptor passes the type of the
// attributes too.
function givenAttributes({ configurable, enumerable, writable }: PropertyAttributes): PropertyAttributes {
  return omitUndefined({ configurable, enumerable, writable })
}

function assertTakesAttributes(object: object, key: PropertyKey, attributes: PropertyAttributes): void {
  const descriptor = Object.getOwnPropertyDescriptor(object, key)
  if (!descriptor) {
    throw new TypeError(`The object has no own property '${String(key)}'.`)
  }
  if ('writable' in attributes && !('writable' in descriptor)) {
    throw new TypeError(`The property '${String(key)}' is an accessor: it cannot be writable or not.`)
  }
  // tried on a copy of the property: throws where it is not configurable and
  // does not take the change
  Object.defineProperty(Object.defineProperty({}, key, descriptor), key, attributes)
}
