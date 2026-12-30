import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { iteratorOf } from '../../src/internal/iteratorOf'

describe(iteratorOf.name, () => {
  it('should give the values of any iterable, with the native iterator methods', () => {
    expect(iteratorOf([1, 2]).toArray()).toEqual([1, 2])
    expect(iteratorOf(new Set([1, 2])).toArray()).toEqual([1, 2])
    expect(iteratorOf('ab').toArray()).toEqual(['a', 'b'])
  })

  it('should wrap an iterator that is not a native one', () => {
    const countdown: Iterable<number> = {
      [Symbol.iterator]: () => {
        let left = 2
        return {
          next: () => {
            return left > 0 ? { value: left--, done: false } : { value: undefined, done: true }
          },
        }
      },
    }
    expect(iteratorOf(countdown).toArray()).toEqual([2, 1])
  })

  it('should refuse what has a next but is no iterable: an async generator would never end', () => {
    async function* stream() {
      yield 1
    }
    expect(() => {
      return iteratorOf(stream() as unknown as Iterable<number>)
    }).toThrow(TypeError)
    const bare = {
      next: () => {
        return { value: 1, done: false }
      },
    }
    expect(() => {
      return iteratorOf(bare as unknown as Iterable<number>)
    }).toThrow(TypeError)
  })

  it('should be typed by the values', () => {
    expectTypeOf(iteratorOf(new Set([1]))).toEqualTypeOf<IteratorObject<number>>()
  })
})
