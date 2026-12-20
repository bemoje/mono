import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { reduceRightMap } from '../reduceRightMap'
import { it } from 'vitest'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

declare const map: Map<string, number>
declare const readonlyMap: ReadonlyMap<string, number>
class Ages extends Map<string, number> {}
declare const ages: Ages
declare const add: (sum: number, value: number) => number
declare const toText: (text: string, value: number) => string
declare const toTextLater: (text: string, value: number) => Promise<string>

describe(reduceRightMap.name, () => {
  it.todo('examples')
  it.todo('should reduce from the last entry to the first')
  it.todo('should hand the reducer (accumulator, value, key, map)')

  describe('types', () => {
    it('should infer the result', () => {
      typeOnly(() => {
        expectTypeOf(reduceRightMap(map, add)).toEqualTypeOf<number>()
        expectTypeOf(reduceRightMap(map, toText, '')).toEqualTypeOf<string>()
      })
    })

    it('should take each input form', () => {
      typeOnly(() => {
        expectTypeOf(
          reduceRightMap(readonlyMap, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
        expectTypeOf(
          reduceRightMap(ages, (accumulator, value) => {
            return value
          })
        ).toEqualTypeOf<number>()
      })
    })

    it('should hand the callback its parameters', () => {
      typeOnly(() => {
        reduceRightMap(map, (accumulator, value, key, container) => {
          expectTypeOf(accumulator).toEqualTypeOf<number>()
          expectTypeOf(value).toEqualTypeOf<number>()
          expectTypeOf(key).toEqualTypeOf<string>()
          expectTypeOf(container).toEqualTypeOf<ReadonlyMap<string, number>>()
          return accumulator
        })
        reduceRightMap(
          map,
          (accumulator) => {
            expectTypeOf(accumulator).toEqualTypeOf<string>()
            return accumulator
          },
          ''
        )
      })
    })

    it('should refuse what it must', () => {
      typeOnly(() => {
        // @ts-expect-error pairs are no Map
        reduceRightMap([['a', 1]], add)
        // @ts-expect-error with no first value the reducer gives the values' type
        reduceRightMap(map, toText)
        // @ts-expect-error a sync form takes no promise
        reduceRightMap(map, toTextLater, '')
        // @ts-expect-error it takes no options
        reduceRightMap(map, toText, '', { concurrency: 2 })
      })
    })
  })
})
