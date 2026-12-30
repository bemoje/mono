import type { StringOfLength } from '../../src/types/StringOfLength'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('StringOfLength', () => {
  it('should be the string when it has the length', () => {
    expectTypeOf<StringOfLength<'ab', 2>>().toEqualTypeOf<'ab'>()
    expectTypeOf<StringOfLength<'', 0>>().toEqualTypeOf<''>()
  })

  it('should be never when it has another length', () => {
    expectTypeOf<StringOfLength<'abc', 2>>().toBeNever()
    expectTypeOf<StringOfLength<'', 1>>().toBeNever()
  })

  it('should be the members of a union that have the length', () => {
    expectTypeOf<StringOfLength<'a' | 'bc' | 'd', 1>>().toEqualTypeOf<'a' | 'd'>()
  })

  it('should take a union of lengths, and any length for number', () => {
    expectTypeOf<StringOfLength<'a' | 'bc' | 'def', 1 | 3>>().toEqualTypeOf<'a' | 'def'>()
    expectTypeOf<StringOfLength<'ab', number>>().toEqualTypeOf<'ab'>()
    expectTypeOf<StringOfLength<'ab', never>>().toBeNever()
  })

  it('should leave a string that is no literal as it is', () => {
    expectTypeOf<StringOfLength<string, 2>>().toEqualTypeOf<string>()
    expectTypeOf<StringOfLength<Uppercase<string>, 2>>().toEqualTypeOf<Uppercase<string>>()
    expectTypeOf<StringOfLength<`${number}`, 2>>().toEqualTypeOf<`${number}`>()
    expectTypeOf<StringOfLength<string & { brand: 1 }, 2>>().toEqualTypeOf<string & { brand: 1 }>()
    expectTypeOf<StringOfLength<`x${string}` | 'ab' | 'abc', 2>>().toEqualTypeOf<`x${string}` | 'ab'>()
  })

  it('should take a string of 1000 characters', () => {
    type Times10<S extends string> = `${S}${S}${S}${S}${S}${S}${S}${S}${S}${S}`
    type Long = Times10<Times10<Times10<'a'>>>
    expectTypeOf<StringOfLength<Long, 1000>>().toEqualTypeOf<Long>()
    expectTypeOf<StringOfLength<Long, 999>>().toBeNever()
  })

  it('should be any for any, and never for never', () => {
    expectTypeOf<StringOfLength<any, 1>>().toBeAny()
    expectTypeOf<StringOfLength<never, 1>>().toBeNever()
  })

  it('should refuse what is no string', () => {
    // @ts-expect-error a number
    expectTypeOf<StringOfLength<12, 2>>()
    // @ts-expect-error unknown
    expectTypeOf<StringOfLength<unknown, 2>>()
  })
})
