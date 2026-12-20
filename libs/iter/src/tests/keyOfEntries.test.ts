import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { keyOfEntries } from '../keyOfEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[number, string]>
declare const isOne: (value: number) => boolean

describe(keyOfEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        keyOfEntries(
          [
            ['a', 1],
            ['b', 2],
            ['c', 2],
          ],
          2
        ),
        'b',
        'the first key'
      )
      assert.deepStrictEqual(keyOfEntries(new Map([['a', 1]]), 5), undefined, 'none')
    }).not.toThrow()
  })
  it('should give the key of the first pair whose value is === the value', () => {
    expect(
      keyOfEntries(
        [
          ['a', 1],
          ['b', 2],
          ['c', 2],
        ],
        2
      )
    ).toBe('b')
    expect(
      keyOfEntries(
        [
          ['a', 1],
          ['b', undefined],
        ],
        undefined
      )
    ).toBe('b')
    expect(keyOfEntries([['a', '1']], 1 as unknown as string)).toBeUndefined()
  })
  it('should stop reading at the first pair that holds it', () => {
    const read: number[] = []
    function* pairs(): Generator<[number, string]> {
      for (let key = 0; key < 3; key++) {
        read.push(key)
        yield [key, `v${key}`]
      }
    }
    expect(keyOfEntries(pairs(), 'v1')).toBe(1)
    expect(read).toEqual([0, 1])
  })
  it('should give a key that is falsy', () => {
    expect(keyOfEntries([[0, 'a']], 'a')).toBe(0)
    expect(keyOfEntries([['', 'b']], 'b')).toBe('')
  })
  it('should give undefined when no value is the value', () => {
    expect(keyOfEntries([['a', 1]], 2)).toBeUndefined()
    expect(keyOfEntries([], 1)).toBeUndefined()
  })
  it('should never find NaN, and find 0 for -0', () => {
    expect(keyOfEntries([['a', Number.NaN]], Number.NaN)).toBeUndefined()
    expect(keyOfEntries([['a', 0]], -0)).toBe('a')
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(keyOfEntries(pairs, 1)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(keyOfEntries(readonlyPairs, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(keyOfEntries(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfEntries(Object.entries(record), 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(keyOfEntries(generator, 'x')).toEqualTypeOf<number | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        keyOfEntries([1, 2], 1)
        // @ts-expect-error the value is of the type of the values
        keyOfEntries(pairs, 'a')
        // @ts-expect-error it takes a value, not a predicate
        keyOfEntries(pairs, isOne)
      })
    })
  })
})
