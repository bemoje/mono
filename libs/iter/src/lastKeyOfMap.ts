import { lastKeyOfEntries } from './lastKeyOfEntries'

/**
 * The last key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
 */
export function lastKeyOfMap<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined {
  return lastKeyOfEntries(map, value)
}
