import type { Kind } from '../../src/internal/Kind'
import { KINDS } from '../../src/internal/KINDS'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { kindOf } from '../../src/internal/kindOf'

const KEYED = [KINDS.map, KINDS.object] as const

function* generate() {
  yield 1
}
async function* stream() {
  yield 1
}

describe(kindOf.name, () => {
  it('should give the kind of the collection', () => {
    expect(kindOf('map', {}, [])).toBe(KINDS.array)
    expect(kindOf('map', {}, new Map())).toBe(KINDS.map)
    expect(kindOf('map', {}, new Set())).toBe(KINDS.set)
    expect(kindOf('map', {}, {})).toBe(KINDS.object)
    expect(kindOf('map', {}, Object.create(null) as object)).toBe(KINDS.object)
  })

  it('should take a subclass of an array, a Map and a Set as its kind', () => {
    class Rows extends Array<number> {}
    class Ages extends Map<string, number> {}
    class Tags extends Set<string> {}
    expect(kindOf('map', {}, new Rows())).toBe(KINDS.array)
    expect(kindOf('map', {}, new Ages())).toBe(KINDS.map)
    expect(kindOf('map', {}, new Tags())).toBe(KINDS.set)
  })

  it('should refuse a sync iterable and name the form for it', () => {
    const helper = { iterable: generate }
    const refusal = new TypeError(
      'map takes an array, a Map, a Set or a plain object: an iterable goes to map.iterable.'
    )
    expect(() => {
      return kindOf('map', helper, generate())
    }).toThrow(refusal)
    expect(() => {
      return kindOf('map', helper, new Uint8Array(1))
    }).toThrow(refusal)
  })

  it('should refuse an async iterable and name the form for it', () => {
    expect(() => {
      return kindOf('map', { iterable: generate, asyncIterable: stream }, stream())
    }).toThrow(
      new TypeError(
        'map takes an array, a Map, a Set or a plain object: an async iterable goes to map.asyncIterable.'
      )
    )
  })

  it('should name the plural forms', () => {
    const helper = { iterables: generate, asyncIterables: stream }
    expect(() => {
      return kindOf('concat', helper, generate(), [KINDS.array])
    }).toThrow(new TypeError('concat takes an array: an iterable goes to concat.iterables.'))
    expect(() => {
      return kindOf('concat', helper, stream(), [KINDS.array])
    }).toThrow(new TypeError('concat takes an array: an async iterable goes to concat.asyncIterables.'))
  })

  it('should name no form when the helper has none', () => {
    expect(() => {
      return kindOf('keyOf', {}, generate(), KEYED)
    }).toThrow(new TypeError('keyOf takes a Map or a plain object, not an iterable.'))
    expect(() => {
      return kindOf('keyOf', {}, stream(), [KINDS.map])
    }).toThrow(new TypeError('keyOf takes a Map, not an async iterable.'))
  })

  it('should name no form for an async iterable when the helper has only the sync form', () => {
    expect(() => {
      return kindOf('mapAsync', { iterable: generate }, stream(), [KINDS.array])
    }).toThrow(new TypeError('mapAsync takes an array, not an async iterable.'))
  })

  it('should refuse a kind that is not taken', () => {
    expect(() => {
      return kindOf('keyOf', {}, [], KEYED)
    }).toThrow(new TypeError('keyOf takes a Map or a plain object, not an array.'))
    expect(() => {
      return kindOf('indexOf', {}, {}, [KINDS.array])
    }).toThrow(new TypeError('indexOf takes an array, not a plain object.'))
  })

  it('should refuse a Promise and say that it is to be awaited', () => {
    expect(() => {
      return kindOf('map', {}, Promise.resolve([1]))
    }).toThrow(new TypeError('map takes an array, a Map, a Set or a plain object, not a Promise: await it first.'))
  })

  it('should refuse an object that is not plain and name its class, and the way to its fields when it has any', () => {
    class Person {
      name = 'Ann'
    }
    const other = 'an object with another prototype'
    const refused: [object, string][] = [
      [new Date(), 'an instance of Date'],
      [new Person(), 'an instance of Person: spread it for its own fields, { ...object }'],
      [
        Object.assign(new Person(), { constructor: { name: 1 } }),
        `${other}: spread it for its own fields, { ...object }`,
      ],
      [
        Object.assign(Object.create({}) as object, { a: 1 }),
        `${other}: spread it for its own fields, { ...object }`,
      ],
      [new WeakMap(), 'an instance of WeakMap'],
      [
        () => {
          return 1
        },
        'an instance of Function',
      ],
      [new (class {})(), other],
      [Object.create({ inherited: 1 }) as object, other],
      [Object.create(Object.create(null) as object) as object, other],
    ]
    for (const [object, word] of refused) {
      expect(() => {
        return kindOf('keyOf', {}, object, KEYED)
      }).toThrow(new TypeError(`keyOf takes a Map or a plain object, not ${word}.`))
    }
  })

  it('should refuse null, undefined and a primitive value, and say which', () => {
    const refused: [unknown, string][] = [
      [null, 'null: for none, give an empty one'],
      [undefined, 'undefined: for none, give an empty one'],
      [1, 'a number'],
      [true, 'a boolean'],
      [Symbol('s'), 'a symbol'],
    ]
    for (const [value, word] of refused) {
      expect(() => {
        return kindOf('map', { iterable: generate }, value, KEYED)
      }).toThrow(new TypeError(`map takes a Map or a plain object, not ${word}.`))
    }
  })

  it('should send a string to the form for an iterable, or say how it is made an array', () => {
    expect(() => {
      return kindOf('map', { iterable: generate }, 'ab', [KINDS.array])
    }).toThrow(new TypeError('map takes an array: a string goes to map.iterable.'))
    expect(() => {
      return kindOf('findLast', {}, 'ab', [KINDS.array])
    }).toThrow(new TypeError('findLast takes an array, not a string: spread it into one, [...values].'))
    expect(() => {
      return kindOf('findLast', {}, generate(), [KINDS.array])
    }).toThrow(new TypeError('findLast takes an array, not an iterable: spread it into one, [...values].'))
    expect(() => {
      return kindOf('keyOf', {}, 'ab', KEYED)
    }).toThrow(new TypeError('keyOf takes a Map or a plain object, not a string.'))
  })

  it('should tell what is only like a Map or a Set that it is none, where one is taken', () => {
    const { get, has, [Symbol.iterator]: iterator } = Map.prototype
    const mapLike = { get, has, size: 0, [Symbol.iterator]: iterator }
    const setLike = { has, size: 0, [Symbol.iterator]: iterator }
    const helper = { iterable: generate }
    for (const like of [mapLike, new URLSearchParams('a=1')]) {
      expect(() => {
        return kindOf('map', helper, like, KEYED)
      }).toThrow(
        new TypeError(
          'map takes a Map or a plain object, not an object that is like a Map but is none: give new Map(object).'
        )
      )
    }
    expect(() => {
      return kindOf('map', helper, setLike, [KINDS.set])
    }).toThrow(
      new TypeError('map takes a Set, not an object that is like a Set but is none: give new Set(object).')
    )
    for (const like of [mapLike, setLike]) {
      expect(() => {
        return kindOf('indexOf', helper, like, [KINDS.array])
      }).toThrow(new TypeError('indexOf takes an array: an iterable goes to indexOf.iterable.'))
    }
  })

  it('should take a plain object that has a key named constructor or then', () => {
    expect(kindOf('map', {}, { constructor: 1, then: 2 })).toBe(KINDS.object)
  })

  it('should call the function by the name it is given, not by the one a minifier leaves', () => {
    const m = () => {
      return undefined
    }
    expect(() => {
      return kindOf('map', Object.assign(m, { iterable: generate }), generate())
    }).toThrow(/^map takes .* goes to map\.iterable\.$/)
  })

  it('should be typed as it is called', () => {
    expectTypeOf(kindOf).parameters.toEqualTypeOf<
      [name: string, helper: object, collection: unknown, taken?: readonly Kind[]]
    >()
    expectTypeOf(kindOf).returns.toEqualTypeOf<Kind>()
  })
})
