import { ExtMap } from '../ExtMap'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'util'
import { it } from 'vitest'

describe('ExtMap', () => {
  describe('constructor', () => {
    it('creates an empty map', () => {
      const map = new ExtMap<string, number>()
      expect(map.size).toBe(0)
    })

    it('creates a map from entries', () => {
      const map = new ExtMap<string, number>([
        ['a', 1],
        ['b', 2],
      ])
      expect(map.size).toBe(2)
      expect(map.get('a')).toBe(1)
      expect(map.get('b')).toBe(2)
    })

    it('creates a map from a plain object', () => {
      const map = new ExtMap<string, number>({ a: 1, b: 2 })
      expect(map.size).toBe(2)
      expect(map.get('a')).toBe(1)
      expect(map.get('b')).toBe(2)
    })

    it('creates an empty map from null', () => {
      const map = new ExtMap<string, number>(null)
      expect(map.size).toBe(0)
    })
  })

  describe('load()', () => {
    it('loads entries into the map', () => {
      const map = new ExtMap<string, number>()
      map.load([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])
      expect(map.size).toBe(3)
      expect(map.get('a')).toBe(1)
      expect(map.get('b')).toBe(2)
      expect(map.get('c')).toBe(3)
    })

    it('returns this for chaining', () => {
      const map = new ExtMap<string, number>()
      const result = map.load([['a', 1]])
      expect(result).toBe(map)
    })

    it('overwrites existing keys', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      map.load([['a', 2]])
      expect(map.get('a')).toBe(2)
    })
  })

  describe('update()', () => {
    it('updates a value with the result of the update function', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      map.update('a', (v) => {
        return (v ?? 0) + 10
      })
      expect(map.get('a')).toBe(11)
    })

    it('sets a value if key does not exist', () => {
      const map = new ExtMap<string, number>()
      map.update('a', (v) => {
        return (v ?? 0) + 5
      })
      expect(map.get('a')).toBe(5)
    })

    it('provides key and map to the update function', () => {
      const map = new ExtMap<string, number>()
      map.update('a', (v, k, m) => {
        expect(k).toBe('a')
        expect(m).toBe(map)
        return 42
      })
      expect(map.get('a')).toBe(42)
    })

    it('returns this for chaining', () => {
      const map = new ExtMap<string, number>()
      const result = map.update('a', () => {
        return 1
      })
      expect(result).toBe(map)
    })
  })

  describe('getOrDefault()', () => {
    it('returns existing value if key exists', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      const value = map.getOrDefault('a', () => {
        return 999
      })
      expect(value).toBe(1)
    })

    it('creates and stores default value if key does not exist', () => {
      const map = new ExtMap<string, number>()
      const value = map.getOrDefault('a', () => {
        return 42
      })
      expect(value).toBe(42)
      expect(map.get('a')).toBe(42) // Value was stored
    })

    it('handles undefined values correctly', () => {
      const map = new ExtMap<string, number | undefined>()
      map.set('a', undefined)
      const value = map.getOrDefault('a', () => {
        return 42
      })
      expect(value).toBeUndefined()
    })

    it('provides key and map to factory function', () => {
      const map = new ExtMap<string, number>()
      map.getOrDefault('a', (k, m) => {
        expect(k).toBe('a')
        expect(m).toBe(map)
        return 42
      })
    })
  })

  describe('sort()', () => {
    it('sorts entries using compare function', () => {
      const map = new ExtMap<string, number>([
        ['c', 3],
        ['a', 1],
        ['b', 2],
      ])

      map.sort(([k1], [k2]) => {
        return k1.localeCompare(k2)
      })

      const entries = Array.from(map.entries())
      expect(entries).toEqual([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])
    })

    it('returns this for chaining', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      const result = map.sort(() => {
        return 0
      })
      expect(result).toBe(map)
    })
  })

  describe('sortByKeys()', () => {
    it('sorts entries by keys', () => {
      const map = new ExtMap<string, number>([
        ['c', 3],
        ['a', 1],
        ['b', 2],
      ])

      map.sortByKeys((a, b) => {
        return a.localeCompare(b)
      })

      const entries = Array.from(map.entries())
      expect(entries).toEqual([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])
    })

    it('returns this for chaining', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      const result = map.sortByKeys(() => {
        return 0
      })
      expect(result).toBe(map)
    })
  })

  describe('sortByValues()', () => {
    it('sorts entries by values', () => {
      const map = new ExtMap<string, number>([
        ['c', 3],
        ['a', 1],
        ['b', 2],
      ])

      map.sortByValues((a, b) => {
        return a - b
      })

      const entries = Array.from(map.entries())
      expect(entries).toEqual([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])
    })

    it('returns this for chaining', () => {
      const map = new ExtMap<string, number>([['a', 1]])
      const result = map.sortByValues(() => {
        return 0
      })
      expect(result).toBe(map)
    })
  })

  describe('clone()', () => {
    it('creates a new map with the same entries', () => {
      const map = new ExtMap<string, number>([
        ['a', 1],
        ['b', 2],
      ])
      const clone = map.clone()

      expect(clone).not.toBe(map)
      expect(clone).toBeInstanceOf(ExtMap)
      expect(clone.size).toBe(2)
      expect(clone.get('a')).toBe(1)
      expect(clone.get('b')).toBe(2)
    })
  })

  describe('toJSON()', () => {
    it('returns an array of entries', () => {
      const map = new ExtMap<string, number>([
        ['a', 1],
        ['b', 2],
      ])
      const json = map.toJSON()
      expect(json).toEqual([
        ['a', 1],
        ['b', 2],
      ])
    })
  })

  describe('Symbol.toStringTag', () => {
    it('returns "ExtMap"', () => {
      const map = new ExtMap<string, number>()
      expect(Object.prototype.toString.call(map)).toBe('[object ExtMap]')
    })
  })

  describe('mapValues', () => {
    it('should transform values while preserving keys', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])

      const doubled = map.mapValues((v) => {
        return v * 2
      })

      expect(doubled.get('a')).toBe(2)
      expect(doubled.get('b')).toBe(4)
      expect(doubled.get('c')).toBe(6)
      expect(doubled).toBeInstanceOf(ExtMap)
    })
  })

  describe('map', () => {
    it('should give a new ExtMap of the key and the value that the mapper returns for each entry', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
      ])

      const mapped = map.map((value, key) => {
        return [key.toUpperCase(), String(value * 2)]
      })

      expect(mapped.entriesArray()).toEqual([
        ['A', '2'],
        ['B', '4'],
      ])
      expect(mapped).toBeInstanceOf(ExtMap)
      expect(map.entriesArray()).toEqual([
        ['a', 1],
        ['b', 2],
      ])
    })
  })

  describe('mapKeys', () => {
    it('should transform keys while preserving values', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])

      const uppercased = map.mapKeys((k) => {
        return k.toUpperCase()
      })

      expect(uppercased.get('A')).toBe(1)
      expect(uppercased.get('B')).toBe(2)
      expect(uppercased.get('C')).toBe(3)
      expect(uppercased).toBeInstanceOf(ExtMap)
    })
  })

  describe('filter', () => {
    it('should filter entries based on predicate', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
        ['c', 3],
        ['d', 4],
      ])

      const evens = map.filter((v) => {
        return v % 2 === 0
      })

      expect(evens.size).toBe(2)
      expect(evens.get('b')).toBe(2)
      expect(evens.get('d')).toBe(4)
      expect(evens.has('a')).toBe(false)
      expect(evens.has('c')).toBe(false)
      expect(evens).toBeInstanceOf(ExtMap)
    })
  })

  describe('forEach', () => {
    it('should execute callback for each entry', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])

      const collected: [string, number][] = []
      map.forEach((value, key) => {
        collected.push([key, value])
      })

      expect(collected).toEqual([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])
    })
  })

  describe('reduce', () => {
    it('should reduce map to a single value', () => {
      const map = new ExtMap([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])

      const sum = map.reduce((acc, value) => {
        return acc + value
      }, 0)

      expect(sum).toBe(6)
    })
  })

  describe('fromObject', () => {
    it('should create an ExtMap from a plain object', () => {
      const map = ExtMap.fromObject({ a: 1, b: 2, c: 3 })
      expect(map).toBeInstanceOf(ExtMap)
      expect(map.size).toBe(3)
      expect(map.get('a')).toBe(1)
      expect(map.get('b')).toBe(2)
      expect(map.get('c')).toBe(3)
    })

    it('should create an empty ExtMap from an empty object', () => {
      const map = ExtMap.fromObject({})
      expect(map).toBeInstanceOf(ExtMap)
      expect(map.size).toBe(0)
    })
  })

  describe('inspect.custom', () => {
    it('should be shown by node as the Map of its entries', () => {
      expect(inspect(new ExtMap([['a', 1]]))).toBe("Map(1) { 'a' => 1 }")
      expect(inspect({ nested: new ExtMap([['a', 1]]) })).toBe("{ nested: Map(1) { 'a' => 1 } }")
    })
  })

  describe('a Map', () => {
    it('should be an instance of Map, so that whatever takes a Map takes it', () => {
      const map = new ExtMap([['a', 1]])
      expect(map).toBeInstanceOf(Map)
      expect(structuredClone(map)).toEqual(new Map([['a', 1]]))
      expect(new Map(map)).toEqual(new Map([['a', 1]]))
    })

    it('should keep the entries in the map itself, with no other object behind it', () => {
      expect('target' in new ExtMap()).toBe(false)
    })
  })
})
