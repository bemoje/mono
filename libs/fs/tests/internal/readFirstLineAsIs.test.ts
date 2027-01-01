import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { readFirstLineAsIs } from '../../src/internal/readFirstLineAsIs'
import { vi } from 'vitest'
import { removeWhenFree } from '../../src/removeWhenFree'

describe(readFirstLineAsIs.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(path.join(os.tmpdir(), 'readFirstLineAsIs-'))
    filepath = path.join(dirpath, 'file.txt')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await removeWhenFree(dirpath)
  })

  it('should keep the whitespace around the line, and leave out its line break', async () => {
    await fs.writeFile(filepath, '\ta \t\r\nb')
    expect(await readFirstLineAsIs(filepath)).toBe('\ta \t')
    expectTypeOf(readFirstLineAsIs).returns.resolves.toBeString()
  })

  it('should leave out a byte order mark, and give an empty text for an empty file', async () => {
    await fs.writeFile(filepath, '\uFEFFa\nb')
    expect(await readFirstLineAsIs(filepath)).toBe('a')
    await fs.writeFile(filepath, '')
    expect(await readFirstLineAsIs(filepath)).toBe('')
  })

  it('should close a file that it does not read to its end', async () => {
    await fs.writeFile(filepath, 'a\n'.repeat(500_000))
    const createReadStream = vi.spyOn(fs, 'createReadStream')
    expect(await readFirstLineAsIs(filepath)).toBe('a')
    expect(createReadStream.mock.results[0]!.value).toHaveProperty('destroyed', true)
  })

  it('should throw for a file that is not there', async () => {
    await expect(readFirstLineAsIs(filepath)).rejects.toThrow('ENOENT')
  })
})
