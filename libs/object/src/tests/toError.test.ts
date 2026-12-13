import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toError } from '../toError'
import vm from 'node:vm'

describe(toError.name, () => {
  it('should return the same error object if input is an instance of Error', () => {
    const error = new Error('Test error')
    const result = toError(error)
    expect(result).toBe(error)
  })

  it('should wrap a value that is no error, with the value as its message and its cause', () => {
    const value = { code: 'X' }
    const result = toError(value)
    expect(result).toBeInstanceOf(Error)
    expect(result.message).toBe('[object Object]')
    expect(result.cause).toBe(value)
    expect(toError('Test error').message).toBe('Test error')
  })

  it('should give a falsy value its own text as the message, and its cause', () => {
    expect(toError(0)).toMatchObject({ message: '0', cause: 0 })
    expect(toError(false)).toMatchObject({ message: 'false', cause: false })
  })

  it('should use default message for null, undefined and an empty text, kept as the cause', () => {
    for (const value of [null, undefined, '']) {
      const result = toError(value)
      expect(result.message).toBe('Unknown error occurred.')
      expect(result.cause).toBe(value)
      expect('cause' in result).toBe(true)
    }
  })

  it('should not throw for a value that cannot be made text, and keep it as the cause', () => {
    for (const value of unprintableValues()) {
      expectWrappedUnprintable(value)
    }
  })

  it('should return an Error of another realm as it is', () => {
    const error = vm.runInNewContext('new TypeError("x")') as unknown
    expect(toError(error)).toBe(error)
  })

  it('should do the same where the runtime has no Error.isError', () => {
    const isError = Error.isError
    // @ts-expect-error: as in Safari, which has no Error.isError
    delete Error.isError
    try {
      const error = vm.runInNewContext('new TypeError("x")') as unknown
      const own = new Error('y')
      expect(toError(error)).toBe(error)
      expect(toError(own)).toBe(own)
      for (const value of unprintableValues()) {
        expectWrappedUnprintable(value)
      }
    } finally {
      Error.isError = isError
    }
  })
})

/** A revoked Proxy throws for any look into it: so the cause is compared by identity alone. */
function expectWrappedUnprintable(value: unknown): void {
  const result = toError(value)
  expect(result.message).toBe('Unknown error occurred.')
  expect(result.cause === value).toBe(true)
}

/** Values that `String()` throws for: no prototype, a `toString` that throws, a revoked Proxy. */
function unprintableValues(): unknown[] {
  const revocable = Proxy.revocable({}, {})
  revocable.revoke()
  const throwing = {
    toString() {
      throw new Error('no text')
    },
  }
  return [Object.create(null), throwing, revocable.proxy]
}
