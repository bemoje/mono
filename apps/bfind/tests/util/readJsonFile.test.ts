import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { readJsonFile } from '../../src/util/readJsonFile'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const base = upath.toUnix(fs.mkdtempSync(upath.join(os.tmpdir(), 'readJsonFile-')))

function fileOf(text: string): string {
  const filepath = upath.join(base, 'file.json')
  fs.writeFileSync(filepath, text)
  return filepath
}

describe(readJsonFile.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should read what the JSON says, also after a byte order mark', () => {
    expect(readJsonFile(fileOf('\uFEFF{"a":1}\n'))).toEqual({ a: 1 })
  })

  it('should name the file in the error of what is no JSON, and of one that is not there', () => {
    const filepath = fileOf('{')
    expect(() => {
      readJsonFile(filepath)
    }).toThrow(`${filepath}: `)
    const missing = upath.join(base, 'none.json')
    expect(() => {
      readJsonFile(missing)
    }).toThrow(expect.objectContaining({ code: 'ENOENT', message: expect.stringContaining(`${missing}: ENOENT`) }))
  })
})
