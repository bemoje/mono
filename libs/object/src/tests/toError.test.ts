import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { toError } from '../toError'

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
})
