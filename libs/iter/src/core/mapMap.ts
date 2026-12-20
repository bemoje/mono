import { mapIterable } from './mapIterable'

/**
 * Maps the value of each entry and keeps its key.
 */
export function mapMap<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R
): Map<K, R> {
  return new Map(
    mapIterable(map, ([key, value]): [K, R] => {
      return [key, mapper(value, key, map)]
    })
  )
}
