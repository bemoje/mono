import { keyOfEntries } from './keyOfEntries'

/**
 * The first key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
 */
export function keyOfMap<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined {
  return keyOfEntries(map, value)
}
