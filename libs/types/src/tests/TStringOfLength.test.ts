import type { TChar } from '../types/TChar'
import type { TDigit } from '../types/TDigit'
import type { TDigits } from '../types/TDigits'
import type { TStringOfLength } from '../types/TStringOfLength'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'

describe('TStringOfLength', () => {
  it('should be the string when it has the length', () => {
    expectTypeOf<TStringOfLength<'ab', 2>>().toEqualTypeOf<'ab'>()
    expectTypeOf<TStringOfLength<'', 0>>().toEqualTypeOf<''>()
  })

  it('should be never when it has another length', () => {
    expectTypeOf<TStringOfLength<'abc', 2>>().toBeNever()
    expectTypeOf<TStringOfLength<'', 1>>().toBeNever()
  })

  it('should be the members of a union that have the length', () => {
    expectTypeOf<TStringOfLength<'a' | 'bc' | 'd', 1>>().toEqualTypeOf<'a' | 'd'>()
  })

  it('should leave a string that is no literal as it is', () => {
    expectTypeOf<TStringOfLength<string, 2>>().toEqualTypeOf<string>()
    expectTypeOf<TChar<string>>().toEqualTypeOf<string>()
  })
})

describe('TDigit', () => {
  it('should be the digit', () => {
    expectTypeOf<TDigit<'5'>>().toEqualTypeOf<'5'>()
  })

  it('should be never for another string', () => {
    expectTypeOf<TDigit<'a'>>().toBeNever()
    expectTypeOf<TDigit<'55'>>().toBeNever()
  })

  it('should be any digit for a string that is no literal', () => {
    expectTypeOf<TDigit<string>>().toEqualTypeOf<TDigits>()
  })
})
