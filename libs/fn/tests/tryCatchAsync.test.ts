import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { tryCatchAsync } from '../src/tryCatchAsync'

describe(tryCatchAsync.name, () => {
  it('should resolve to what the function resolves to', async () => {
    const result = await tryCatchAsync(async () => {
      return 23
    })

    expect(result).toBe(23)
    expectTypeOf(result).toEqualTypeOf<number | Error>()
  })

  it('should resolve to the Error that the function rejects with', async () => {
    const thrown = new RangeError('too far')

    await expect(
      tryCatchAsync(async () => {
        throw thrown
      })
    ).resolves.toBe(thrown)
  })

  it('should resolve to the Error that the function throws before it returns a promise', async () => {
    const thrown = new RangeError('too far')

    await expect(
      tryCatchAsync((): Promise<number> => {
        throw thrown
      })
    ).resolves.toBe(thrown)
  })

  it('should resolve to any other rejection as the cause of an Error with its text', async () => {
    const thrown: unknown = 'bob'
    const result = await tryCatchAsync(() => {
      return Promise.reject(thrown)
    })

    expect(result).toStrictEqual(new Error('bob', { cause: 'bob' }))
  })
})
