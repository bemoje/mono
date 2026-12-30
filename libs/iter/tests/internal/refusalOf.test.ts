import type { Kind } from '../../src/internal/Kind'
import { KINDS } from '../../src/internal/KINDS'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { refusalOf } from '../../src/internal/refusalOf'

describe(refusalOf.name, () => {
  it('should end the sentence with what was given, and what to do with it', () => {
    const helper = { iterable: () => {} }
    expect(refusalOf('map', helper, 'ab', [KINDS.array])).toBe(': a string goes to map.iterable')
    expect(refusalOf('map', helper, null, [KINDS.array])).toBe(', not null: for none, give an empty one')
    expect(refusalOf('map', helper, 1n, [KINDS.array])).toBe(', not a bigint')
    expect(refusalOf('map', helper, new Date(), [KINDS.array])).toBe(', not an instance of Date')
  })
  it('should tell to spread an instance only where an object is taken', () => {
    class Person {
      name = 'Ann'
    }
    expect(refusalOf('swap', {}, new Person(), [KINDS.array])).toBe(', not an instance of Person')
    expect(refusalOf('keysOf', {}, new Person(), [KINDS.map, KINDS.object])).toBe(
      ', not an instance of Person: spread it for its own fields, { ...object }'
    )
  })
  it('should be typed as it is called', () => {
    expectTypeOf(refusalOf).parameters.toEqualTypeOf<
      [name: string, helper: object, refused: unknown, taken: readonly Kind[]]
    >()
  })
})
