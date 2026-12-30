import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { toError } from '../src/toError'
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

  it('should take any value and return an Error', () => {
    expectTypeOf(toError).toEqualTypeOf<(error: unknown) => Error>()
  })

  it('should return an Error of another realm as it is', () => {
    const error = vm.runInNewContext('new TypeError("x")') as unknown
    expect(toError(error)).toBe(error)
  })

  describe('where the runtime has no Error.isError, as Safari', () => {
    // there is one: the tests run on a node that has Error.isError (24.3 and later)
    const isError = Object.getOwnPropertyDescriptor(Error, 'isError')!
    beforeEach(() => {
      Reflect.deleteProperty(Error, 'isError')
    })
    afterEach(() => {
      Object.defineProperty(Error, 'isError', isError)
    })

    it('should return an Error as it is, and wrap one of another realm', () => {
      const own = new Error('y')
      const error = vm.runInNewContext('new TypeError("x")') as unknown
      expect(toError(own)).toBe(own)
      expect(toError(error).cause).toBe(error)
    })

    it('should wrap an object that only says it is an Error', () => {
      const value = { [Symbol.toStringTag]: 'Error' }
      expect(toError(value)).toMatchObject({ message: '[object Error]', cause: value })
    })

    it('should not throw for a value that cannot be made text', () => {
      for (const value of unprintableValues()) {
        expectWrappedUnprintable(value)
      }
    })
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
