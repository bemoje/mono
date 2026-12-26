import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { readCsvFile } from '../readCsvFile'
import upath from 'upath'

describe(readCsvFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'readCsvFile-'))
    filepath = upath.join(dirpath, 'file.csv')
  })

  afterEach(async () => {
    await fs.remove(dirpath)
  })

  it('examples', async () => {
    await fs.writeFile(filepath, 'name,age\nAda,36\n')
    await expect(
      (async () => {
        assert.deepStrictEqual(await readCsvFile(filepath, {}), [{ name: 'Ada', age: '36' }])
      })()
    ).resolves.not.toThrow()
  })

  it('should read every row, parsed with the options', async () => {
    await fs.writeFile(filepath, 'name;age\r\nAda;36\r\nAlan;41')

    expect(await readCsvFile(filepath, { separator: ';' })).toEqual([
      { name: 'Ada', age: '36' },
      { name: 'Alan', age: '41' },
    ])
  })

  it('should read a file that starts with a byte order mark, as Excel writes', async () => {
    await fs.writeFile(filepath, '\uFEFFname,age\r\nAda,36\r\n')

    expect(await readCsvFile(filepath, {})).toEqual([{ name: 'Ada', age: '36' }])
  })

  it('should read no rows from an empty file', async () => {
    await fs.writeFile(filepath, '')

    expect(await readCsvFile(filepath, {})).toEqual([])
  })

  it('should read no rows from a file with a header only', async () => {
    await fs.writeFile(filepath, 'name,age\n')

    expect(await readCsvFile(filepath, {})).toEqual([])
  })

  it('should reject for a file that is missing', async () => {
    await expect(readCsvFile(filepath, {})).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('should reject for a row that does not parse, also the last one', async () => {
    for (const content of ['name,age\nAda\nAlan,41\n', 'name,age\nAda,36\nAlan']) {
      await fs.writeFile(filepath, content)

      await expect(readCsvFile(filepath, { strict: true })).rejects.toThrow('Row length does not match headers')
    }
  })
})
