import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { isCaseInsensitive } from '../../../src/repo/files/isCaseInsensitive'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(isCaseInsensitive.name, () => {
  it('should find a root in the other case where the file system does', () => {
    const tmp = upath.normalize(os.tmpdir())
    const isFound = fs.existsSync(tmp.toUpperCase()) && fs.existsSync(tmp.toLowerCase())
    expect(isCaseInsensitive(tmp)).toBe(isFound)
  })

  it('should take a root that is not there, or has no letter, as case-sensitive', () => {
    expect(isCaseInsensitive(upath.join(os.tmpdir(), 'not-there-at-all'))).toBe(false)
    expect(isCaseInsensitive('0123')).toBe(false)
  })
})
