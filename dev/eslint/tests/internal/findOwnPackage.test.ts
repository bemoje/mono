import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findOwnPackage } from '../../src/internal/findOwnPackage'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'find-own-package-')))
afterAll(() => {
  return removeWhenFree(dir)
})

describe(findOwnPackage.name, () => {
  it('should let through a failure to read a package.json other than its absence or not being JSON', () => {
    fs.mkdirSync(path.join(dir, 'pkg/package.json'), { recursive: true })
    expect(() => {
      return findOwnPackage(path.join(dir, 'pkg/file.ts'))
    }).toThrow(expect.objectContaining({ code: 'EISDIR' }))
  })
})
