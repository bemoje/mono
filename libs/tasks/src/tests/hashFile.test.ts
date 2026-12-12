import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { hashFile } from '../hashFile'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(hashFile.name, () => {
  let base: string

  beforeEach(() => {
    base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'hash-file-')))
  })
  afterEach(() => {
    fs.removeSync(base)
  })

  it('should give the SHA-256 of the content, in hex', async () => {
    const file = upath.join(base, 'a.txt')
    fs.writeFileSync(file, 'abc')
    expect(await hashFile(file)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('should give the same hash for the same content, and another for other content', async () => {
    fs.writeFileSync(upath.join(base, 'a'), 'x')
    fs.writeFileSync(upath.join(base, 'b'), 'x')
    fs.writeFileSync(upath.join(base, 'c'), 'y')
    const [a, b, c] = await Promise.all(
      ['a', 'b', 'c'].map((name) => {
        return hashFile(upath.join(base, name))
      })
    )
    expect(a).toBe(b)
    expect(a).not.toBe(c)
  })

  it('should reject when the file is not there', async () => {
    await expect(hashFile(upath.join(base, 'none'))).rejects.toThrow('ENOENT')
  })
})
