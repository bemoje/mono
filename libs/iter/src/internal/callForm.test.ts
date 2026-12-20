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

describe(callForm.name, () => {
  it('should call the form of the kind of the collection', () => {
    expect(callForm('kind', kindNames, [], [])).toBe('array')
    expect(callForm('kind', kindNames, new Map(), [])).toBe('map')
    expect(callForm('kind', kindNames, new Set(), [])).toBe('set')
    expect(callForm('kind', kindNames, {}, [])).toBe('object')
    expect(callForm('kind', kindNames, Object.create(null) as object, [])).toBe('object')
  })
  it('should take a subclass of an array, a Map and a Set as its kind', () => {
    class Rows extends Array<number> {}
    class Ages extends Map<string, number> {}
    class Tags extends Set<string> {}
    expect(callForm('kind', kindNames, new Rows(), [])).toBe('array')
    expect(callForm('kind', kindNames, new Ages(), [])).toBe('map')
    expect(callForm('kind', kindNames, new Tags(), [])).toBe('set')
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
    expect(callForm('helper', forms, collection, ['one', 2])).toBe('given')
    expect(calls).toEqual([[collection, 'one', 2]])
    expect(calls[0][0]).toBe(collection)
  })
  it('should refuse another iterable', () => {
    const generator = (function* () {
      yield 1
    })()
    const stream = (async function* () {
      yield 1
    })()
    expect(() => {
      return callForm('kind', kindNames, generator, [])
    }).toThrow(TypeError)
    expect(() => {
      return callForm('kind', kindNames, stream, [])
    }).toThrow(TypeError)
    expect(() => {
      return callForm('kind', kindNames, new Uint8Array(1), [])
    }).toThrow(/kind\.iterable/)
  })
  it('should refuse a kind the helper has no form for', () => {
    expect(() => {
      return callForm('keyOf', { map: kindNames.map }, [], [])
    }).toThrow(new TypeError('keyOf does not take an array.'))
    expect(() => {
      return callForm('flatMap', { map: kindNames.map }, {}, [])
    }).toThrow(new TypeError('flatMap does not take a plain object.'))
  })
})
