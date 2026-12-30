import type { PropertyKeysOptions } from '../src/types/PropertyKeysOptions'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { propertyKeysOf } from '../src/propertyKeysOf'

const SHOWN = Symbol('shown')
const HIDDEN = Symbol('hidden')

function makeObject(): object {
  const object = { shown: 1, hidden: 1, [SHOWN]: 1, [HIDDEN]: 1 }
  Object.defineProperty(object, 'hidden', { enumerable: false })
  return Object.defineProperty(object, HIDDEN, { enumerable: false })
}

describe(propertyKeysOf.name, () => {
  it('examples', () => {
    expect(() => {
      class Animal {
        eat() {}
      }
      class Dog extends Animal {
        name = 'Rex'
        bark() {}
      }
      const ignore = propertyKeysOf(Object.prototype)
      const keys = propertyKeysOf(new Dog(), { type: 'string', chain: true, ignore })
      assert.deepStrictEqual(keys, ['name', 'bark', 'eat'])
    }).not.toThrow()
  })

  it('should give every own key, in the order of Reflect.ownKeys', () => {
    expect(propertyKeysOf(makeObject())).toEqual(['shown', 'hidden', SHOWN, HIDDEN])
    expect(propertyKeysOf({ [SHOWN]: 1, b: 1, 2: 1, 1: 1 })).toEqual(['1', '2', 'b', SHOWN])
    expect(propertyKeysOf({})).toEqual([])
  })

  it('should keep the keys of each combination of type and enumerable', () => {
    const cases: [PropertyKeysOptions, (string | symbol)[]][] = [
      [{ type: 'string' }, ['shown', 'hidden']],
      [{ type: 'symbol' }, [SHOWN, HIDDEN]],
      [{ enumerable: true }, ['shown', SHOWN]],
      [{ enumerable: false }, ['hidden', HIDDEN]],
      [{ type: 'string', enumerable: true }, ['shown']],
      [{ type: 'string', enumerable: false }, ['hidden']],
      [{ type: 'symbol', enumerable: true }, [SHOWN]],
      [{ type: 'symbol', enumerable: false }, [HIDDEN]],
      [{ type: undefined, enumerable: undefined }, ['shown', 'hidden', SHOWN, HIDDEN]],
    ]
    for (const [options, keys] of cases) {
      expect(propertyKeysOf(makeObject(), options)).toEqual(keys)
    }
  })

  it('should leave out the ignored keys, a number as its string, from any iterable', () => {
    expect(propertyKeysOf(makeObject(), { ignore: ['shown', HIDDEN, 'missing'] })).toEqual(['hidden', SHOWN])
    expect(propertyKeysOf({ 1: 'a', 2: 'b' }, { ignore: new Set([1]).values() })).toEqual(['2'])
  })

  describe('chain', () => {
    it('should add the keys of each prototype, the nearest first and each key once', () => {
      const base = { a: 1, b: 1 }
      const middle = Object.assign(Object.create(base), { b: 2, c: 2 })
      const object = Object.assign(Object.create(middle), { c: 3, d: 3 })
      expect(propertyKeysOf(object, { chain: true, enumerable: true })).toEqual(['c', 'd', 'b', 'a'])
      expect(propertyKeysOf(object, { chain: false })).toEqual(['c', 'd'])
    })

    it('should include Object.prototype', () => {
      expect(propertyKeysOf({ a: 1 }, { chain: true })).toEqual(['a', ...Reflect.ownKeys(Object.prototype)])
      expect(propertyKeysOf(Object.create(null), { chain: true })).toEqual([])
    })

    it('should ask the nearest object that has a key whether it is enumerable, as for-in does', () => {
      const object: object = Object.create({ a: 1, b: 1 })
      Object.defineProperty(object, 'a', { value: 2, enumerable: false })
      expect(propertyKeysOf(object, { chain: true, enumerable: true })).toEqual(['b'])
      expect(propertyKeysOf(object, { chain: true, enumerable: false })).toContain('a')
    })
  })

  it('should type the keys by the type option', () => {
    expectTypeOf(propertyKeysOf({}, { type: 'string', chain: true })).toEqualTypeOf<string[]>()
    expectTypeOf(propertyKeysOf({}, { type: 'symbol' })).toEqualTypeOf<symbol[]>()
    expectTypeOf(propertyKeysOf({})).toEqualTypeOf<(string | symbol)[]>()
    expectTypeOf(propertyKeysOf({}, { enumerable: true })).toEqualTypeOf<(string | symbol)[]>()
    expectTypeOf(propertyKeysOf({}, {} as PropertyKeysOptions)).toEqualTypeOf<(string | symbol)[]>()
    // @ts-expect-error no such type of key
    propertyKeysOf({}, { type: 'number' })
  })
})
