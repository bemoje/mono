import { describe } from 'vitest'
import { expect } from 'vitest'
import { isUnreadableError } from '../src/isUnreadableError'
import { it } from 'vitest'

describe(isUnreadableError.name, () => {
  it.each(['EACCES', 'EPERM', 'EBUSY', 'UNKNOWN', 'ENOTCONN', 'ESTALE', 'EHOSTDOWN'])(
    'should be true for %s',
    (code) => {
      expect(isUnreadableError(Object.assign(new Error(code), { code }))).toBe(true)
    }
  )

  it('should be false for any other error and for what has no code', () => {
    for (const thrown of [{ code: 'ENOENT' }, { code: 'EIO' }, new Error('EPERM'), 'EPERM', null, undefined]) {
      expect(isUnreadableError(thrown)).toBe(false)
    }
  })
})
