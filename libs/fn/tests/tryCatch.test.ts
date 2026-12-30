import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { tryCatch } from '../src/tryCatch'

describe(tryCatch.name, () => {
  it('should return what the function returns', () => {
    const result = tryCatch(() => {
      return 23
    })

    expect(result).toBe(23)
    expectTypeOf(result).toEqualTypeOf<number | Error>()
  })

  it('should return the Error that the function throws', () => {
    const thrown = new RangeError('too far')

    expect(
      tryCatch(() => {
        throw thrown
      })
    ).toBe(thrown)
  })

  it('should return any other thrown value as the cause of an Error with its text', () => {
    const thrown: unknown = 'bob'
    const result = tryCatch(() => {
      throw thrown
    })

    expect(result).toStrictEqual(new Error('bob', { cause: 'bob' }))
  })

  it('should return an Error for a thrown value that cannot be made text', () => {
    const thrown: unknown = Object.create(null)
    const result = tryCatch(() => {
      throw thrown
    })

    expect(result).toBeInstanceOf(Error)
    expect((result as Error).cause).toBe(thrown)
  })
})
