import { describe } from 'vitest'
import { expect } from 'vitest'
import { isSystemError } from '../../src/internal/isSystemError'
import { it } from 'vitest'

describe(isSystemError.name, () => {
  it('should be true for an error that names the call of the system that failed', () => {
    expect(isSystemError(Object.assign(new Error('ENOENT'), { code: 'ENOENT', syscall: 'open' }))).toBe(true)
  })

  it('should be false for any other error, and for what is no error', () => {
    for (const thrown of [new TypeError('broken'), { syscall: 'open' }, 'ENOENT', undefined]) {
      expect(isSystemError(thrown)).toBe(false)
    }
  })
})
