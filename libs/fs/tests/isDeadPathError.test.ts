import { describe } from 'vitest'
import { expect } from 'vitest'
import { isDeadPathError } from '../src/isDeadPathError'
import { it } from 'vitest'

describe(isDeadPathError.name, () => {
  it.each(['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG'])('should be true for %s', (code) => {
    expect(isDeadPathError(Object.assign(new Error(code), { code }))).toBe(true)
  })

  it('should be false for any other error and for what has no code', () => {
    for (const thrown of [{ code: 'EPERM' }, { code: 'EIO' }, new Error('ENOENT'), 'ENOENT', null, undefined]) {
      expect(isDeadPathError(thrown)).toBe(false)
    }
  })
})
