import { describe } from 'vitest'
import { enumerate } from '../../src/internal/enumerate'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe(enumerate.name, () => {
  it('should give each value with its index, reading one at a time', () => {
    let read = 0
    function* letters() {
      for (const letter of ['a', 'b']) {
        read++
        yield letter
      }
    }
    const entries = enumerate(letters())
    expect(entries.next().value).toEqual([0, 'a'])
    expect(read).toBe(1)
    expect([...entries]).toEqual([[1, 'b']])
    expectTypeOf(entries).toEqualTypeOf<IteratorObject<[index: number, value: string], undefined>>()
  })
})
