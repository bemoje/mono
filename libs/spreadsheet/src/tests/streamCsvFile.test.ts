import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { once } from 'node:events'
import os from 'node:os'
import { streamCsvFile } from '../streamCsvFile'
import upath from 'upath'
import { vi } from 'vitest'

describe(streamCsvFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'streamCsvFile-'))
    filepath = upath.join(dirpath, 'file.csv')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await fs.remove(dirpath)
  })

  it('examples', async () => {
    await fs.writeFile(filepath, 'name,age\nAda,36\n')
    await expect(
      (async () => {
        for await (const row of await streamCsvFile(filepath, {})) {
          assert.deepStrictEqual(row, { name: 'Ada', age: '36' })
        }
      })()
    ).resolves.not.toThrow()
  })

  it('should stream the rows, parsed with the options', async () => {
    await fs.writeFile(filepath, 'name;age\nAda;36\nAlan;41\n')
    const stream = await streamCsvFile(filepath, { separator: ';' })
    const rows: unknown[] = []
    stream.on('data', (row) => {
      rows.push(row)
    })

    await once(stream, 'end')

    expect(rows).toEqual([
      { name: 'Ada', age: '36' },
      { name: 'Alan', age: '41' },
    ])
  })

  it('should emit the error of a file that is missing', async () => {
    const stream = await streamCsvFile(filepath, {})

    const [error] = await once(stream, 'error')

    expect(error).toMatchObject({ code: 'ENOENT' })
  })

  it('should keep the error for a caller that reads later', async () => {
    const stream = await streamCsvFile(filepath, {})
    // not events.once, which would itself take the error
    await vi.waitFor(() => {
      expect(stream.closed).toBe(true)
    })

    await expect(stream.toArray()).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('should pass on the error of a row that does not parse', async () => {
    await fs.writeFile(filepath, 'name,age\nAda\n')
    const stream = await streamCsvFile(filepath, { strict: true })

    await expect(stream.toArray()).rejects.toThrow('Row length does not match headers')
  })

  it('should close the file when the stream is destroyed early', async () => {
    await fs.writeFile(filepath, `name,age\n${'Ada,36\n'.repeat(100_000)}`)
    const createReadStream = vi.spyOn(fs, 'createReadStream')
    const stream = await streamCsvFile(filepath, {})
    const file = createReadStream.mock.results[0].value as fs.ReadStream
    await once(stream, 'readable')
    expect(file.closed).toBe(false)

    stream.destroy()

    await vi.waitFor(() => {
      expect(file.closed).toBe(true)
    })
    expect(file.bytesRead).toBeLessThan((await fs.stat(filepath)).size)
  })
})
