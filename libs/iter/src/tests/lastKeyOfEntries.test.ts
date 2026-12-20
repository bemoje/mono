import assert from 'node:assert'
import { expect } from 'vitest'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { lastKeyOfEntries } from '../lastKeyOfEntries'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const pairs: [string, number][]
declare const readonlyPairs: readonly (readonly ['a' | 'b', number])[]
declare const map: Map<string, number>
declare const record: Record<string, number>
declare const generator: Generator<[number, string]>

describe(lastKeyOfEntries.name, () => {
  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(
        lastKeyOfEntries(
          [
            ['a', 1],
            ['b', 2],
            ['c', 2],
          ],
          2
        ),
        'c',
        'the last key'
      )
      assert.deepStrictEqual(lastKeyOfEntries(new Map([['a', 1]]), 5), undefined, 'none')
    }).not.toThrow()
  })
  it('should give the key of the last pair whose value is === the value', () => {
    expect(
      lastKeyOfEntries(
        [
          ['a', 1],
          ['b', 2],
          ['c', 2],
        ],
        2
      )
    ).toBe('c')
    expect(lastKeyOfEntries([['a', 2]], 2)).toBe('a')
  })
  it('should give a key that is falsy', () => {
    expect(lastKeyOfEntries([[0, 'a']], 'a')).toBe(0)
    expect(lastKeyOfEntries([['', 'b']], 'b')).toBe('')
  })
  it('should give undefined when no value is the value', () => {
    expect(lastKeyOfEntries([['a', 1]], 2)).toBeUndefined()
    expect(lastKeyOfEntries([], 1)).toBeUndefined()
  })
  it('should leave the input unchanged', () => {
    const entries: [string, number][] = [
      ['a', 1],
      ['b', 2],
    ]
    lastKeyOfEntries(entries, 1)
    expect(entries).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfEntries(pairs, 1)).toEqualTypeOf<string | undefined>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(lastKeyOfEntries(readonlyPairs, 1)).toEqualTypeOf<'a' | 'b' | undefined>()
        expectTypeOf(lastKeyOfEntries(map, 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOfEntries(Object.entries(record), 1)).toEqualTypeOf<string | undefined>()
        expectTypeOf(lastKeyOfEntries(generator, 'x')).toEqualTypeOf<number | undefined>()
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error numbers are no pairs
        lastKeyOfEntries([1, 2], 1)
        // @ts-expect-error the value is of the type of the values
        lastKeyOfEntries(pairs, 'a')
      })
    })
  })
})
