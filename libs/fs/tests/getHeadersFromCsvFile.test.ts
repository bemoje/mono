import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { getHeadersFromCsvFile } from '../src/getHeadersFromCsvFile'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '../src/removeWhenFree'

describe(getHeadersFromCsvFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(path.join(os.tmpdir(), 'getHeadersFromCsvFile-'))
    filepath = path.join(dirpath, 'file.csv')
  })

  afterEach(async () => {
    await removeWhenFree(dirpath)
  })

  it('should return the parsed headers from the first line of a CSV file', async () => {
    await fs.writeFile(filepath, '\uFEFF"full;name"; age ;city\nAnn;31;Oslo')
    const headers = await getHeadersFromCsvFile(filepath)
    expect(headers).toEqual(['full;name', 'age', 'city'])
    expectTypeOf(headers).toEqualTypeOf<string[]>()
  })

  it('should keep an empty first and last name when the delimiter is a tab', async () => {
    await fs.writeFile(filepath, '\tname\t\n1\tAnn\tx')
    expect(await getHeadersFromCsvFile(filepath, '\t')).toEqual(['', 'name', ''])
  })

  it('should throw when the file is empty or its first line has no text', async () => {
    for (const text of ['', '\t\t\n1\t2\t3']) {
      await fs.writeFile(filepath, text)
      await expect(getHeadersFromCsvFile(filepath, '\t')).rejects.toThrow(
        `No first line found in file: ${filepath}`
      )
    }
  })
})
