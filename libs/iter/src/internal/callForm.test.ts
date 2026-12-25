import { callForm } from './callForm'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const kindNames = {
  array: () => {
    return 'array'
  },
  map: () => {
    return 'map'
  },
  set: () => {
    return 'set'
  },
  object: () => {
    return 'object'
  },
}

const form = () => {
  return undefined
}

function kind() {
  return undefined
}
function helper() {
  return undefined
}
function keyOf() {
  return undefined
}
function flatMap() {
  return undefined
}
function named(name: string, forms: object = {}) {
  const fn = () => {
    return undefined
  }
  Object.defineProperty(fn, 'name', { value: name })
  return Object.assign(fn, forms)
}

const generator = (function* () {
  yield 1
})()
const stream = (async function* () {
  yield 1
})()

describe(callForm.name, () => {
  it('should call the form of the kind of the collection', () => {
    expect(callForm(kind, kindNames, [], [])).toBe('array')
    expect(callForm(kind, kindNames, new Map(), [])).toBe('map')
    expect(callForm(kind, kindNames, new Set(), [])).toBe('set')
    expect(callForm(kind, kindNames, {}, [])).toBe('object')
    expect(callForm(kind, kindNames, Object.create(null) as object, [])).toBe('object')
  })
  it('should take a subclass of an array, a Map and a Set as its kind', () => {
    class Rows extends Array<number> {}
    class Ages extends Map<string, number> {}
    class Tags extends Set<string> {}
    expect(callForm(kind, kindNames, new Rows(), [])).toBe('array')
    expect(callForm(kind, kindNames, new Ages(), [])).toBe('map')
    expect(callForm(kind, kindNames, new Tags(), [])).toBe('set')
  })
  it('should hand the form the collection and the rest', () => {
    const calls: unknown[][] = []
    const collection = { a: 1 }
    const forms = {
      object: (...args: unknown[]) => {
        calls.push(args)
        return 'given'
      },
    }
    expect(callForm(helper, forms, collection, ['one', 2])).toBe('given')
    expect(calls).toEqual([[collection, 'one', 2]])
    expect(calls[0][0]).toBe(collection)
  })
  it('should refuse a sync iterable and name the form for it', () => {
    const sync = named('kind', { iterable: form })
    expect(() => {
      return callForm(sync, kindNames, generator, [])
    }).toThrow(
      new TypeError('kind takes an array, a Map, a Set or a plain object: an iterable goes to kind.iterable.')
    )
    expect(() => {
      return callForm(sync, kindNames, new Uint8Array(1), [])
    }).toThrow(/kind\.iterable/)
  })
  it('should refuse an async iterable and name the form for it', () => {
    const both = named('kind', { iterable: form, asyncIterable: form })
    expect(() => {
      return callForm(both, kindNames, stream, [])
    }).toThrow(
      new TypeError(
        'kind takes an array, a Map, a Set or a plain object: an async iterable goes to kind.asyncIterable.'
      )
    )
  })
  it('should name the plural forms', () => {
    const concat = named('concat', { iterables: form, asyncIterables: form })
    expect(() => {
      return callForm(concat, { array: kindNames.array }, generator, [])
    }).toThrow(new TypeError('concat takes an array: an iterable goes to concat.iterables.'))
    expect(() => {
      return callForm(concat, { array: kindNames.array }, stream, [])
    }).toThrow(new TypeError('concat takes an array: an async iterable goes to concat.asyncIterables.'))
  })
  it('should name no form when the helper has none', () => {
    expect(() => {
      return callForm(keyOf, { map: kindNames.map, object: kindNames.object }, generator, [])
    }).toThrow(new TypeError('keyOf takes a Map or a plain object, not an iterable.'))
    expect(() => {
      return callForm(keyOf, { map: kindNames.map }, stream, [])
    }).toThrow(new TypeError('keyOf takes a Map, not an async iterable.'))
  })
  it('should name no form for an async iterable when the helper has only the sync form', () => {
    const mapAsync = named('mapAsync', { iterable: form })
    expect(() => {
      return callForm(mapAsync, { array: kindNames.array }, stream, [])
    }).toThrow(new TypeError('mapAsync takes an array, not an async iterable.'))
  })
  it('should refuse a kind the helper has no form for', () => {
    expect(() => {
      return callForm(keyOf, { map: kindNames.map }, [], [])
    }).toThrow(new TypeError('keyOf does not take an array.'))
    expect(() => {
      return callForm(flatMap, { map: kindNames.map }, {}, [])
    }).toThrow(new TypeError('flatMap does not take a plain object.'))
  })
})
