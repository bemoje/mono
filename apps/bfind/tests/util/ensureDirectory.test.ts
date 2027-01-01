import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { ensureDirectory } from '../../src/util/ensureDirectory'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

const base = upath.toUnix(fs.mkdtempSync(upath.join(os.tmpdir(), 'ensureDirectory-')))

describe(ensureDirectory.name, () => {
  afterAll(() => {
    fs.rmSync(base, { recursive: true, force: true })
  })

  it('should make a directory with those it is in, also when it is there', () => {
    const dirpath = upath.join(base, 'a', 'b')
    ensureDirectory(dirpath)
    ensureDirectory(dirpath)
    expect(fs.statSync(dirpath).isDirectory()).toBe(true)
  })

  it.runIf(process.platform === 'win32')('should say that a directory has a name Windows refuses', () => {
    expect(() => {
      ensureDirectory(upath.join(base, 'a|b'))
    }).toThrow(expect.objectContaining({ code: 'EINVAL', message: expect.stringContaining('invalid characters') }))
  })
})
