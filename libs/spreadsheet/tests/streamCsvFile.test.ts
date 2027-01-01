import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { once } from 'node:events'
import os from 'node:os'
import { Readable } from 'node:stream'
import { streamCsvFile } from '../src/streamCsvFile'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(streamCsvFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'streamCsvFile-'))
    filepath = upath.join(dirpath, 'file.csv')
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    await removeWhenFree(dirpath)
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

  it('should not take raw', async () => {
    await fs.writeFile(filepath, 'name\nAda\n')

    // @ts-expect-error raw is left out of the options
    expect(await (await streamCsvFile(filepath, { raw: true })).toArray()).toEqual([{}])
  })

  async function readRows(content: string, options: Parameters<typeof streamCsvFile>[1]) {
    await fs.writeFile(filepath, content)
    return (await streamCsvFile(filepath, options)).toArray()
  }

  it('should leave a byte order mark out of the first header, also a quoted one', async () => {
    for (const header of ['name', '"name"']) {
      expect(await readRows(`\uFEFF${header},age\nAda,36\n`, {})).toEqual([{ name: 'Ada', age: '36' }])
    }
  })

  it('should leave a byte order mark out of a first line that is a row', async () => {
    expect(await readRows('\uFEFFAda,36\n', { headers: false })).toEqual([{ 0: 'Ada', 1: '36' }])
    expect(await readRows('\uFEFF"Ada",36\n', { headers: ['name', 'age'] })).toEqual([{ name: 'Ada', age: '36' }])
  })

  it('should give mapHeaders and skipComments the content without a byte order mark', async () => {
    const mapHeaders = vi.fn(({ header }: { header: string }) => {
      return header.toUpperCase()
    })

    expect(await readRows('\uFEFF# people\nname\nAda\n', { mapHeaders, skipComments: true })).toEqual([
      { NAME: 'Ada' },
    ])
    expect(mapHeaders).toHaveBeenCalledWith({ header: 'name', index: 0 })
  })

  it('should keep a U+FEFF that does not start the file', async () => {
    expect(await readRows('\uFEFF\uFEFFname,\uFEFFage\n\uFEFFAda,36\n', {})).toEqual([
      { '\uFEFFname': '\uFEFFAda', '\uFEFFage': '36' },
    ])
  })

  it('should leave out a byte order mark that is split over chunks', async () => {
    const bytes = Buffer.from('\uFEFFname\nAda\n')
    for (const ends of [[1], [2], [3], [1, 2]]) {
      const chunks = [0, ...ends].map((start, i) => {
        return bytes.subarray(start, ends[i])
      })
      vi.spyOn(fs, 'createReadStream').mockReturnValueOnce(Readable.from(chunks) as fs.ReadStream)

      expect(await (await streamCsvFile(filepath, {})).toArray()).toEqual([{ name: 'Ada' }])
    }
  })

  it('should read no rows from a file that holds only a byte order mark', async () => {
    expect(await readRows('\uFEFF', {})).toEqual([])
    expect(await readRows('\uFEFF', { headers: ['name'] })).toEqual([])
    expect(await readRows('\uFEFF', { headers: false })).toEqual([])
  })

  it('should read a file that is shorter than a byte order mark', async () => {
    expect(await readRows('a', { headers: false })).toEqual([{ 0: 'a' }])
    expect(await readRows('a\n', { headers: ['name'] })).toEqual([{ name: 'a' }])
  })

  it('should count the byte offsets from the start of the file', async () => {
    const options = { outputByteOffset: true }

    expect(await readRows('\uFEFFname\nAda\n', options)).toEqual([{ row: { name: 'Ada' }, byteOffset: 8 }])
    expect(await readRows('name\nAda\n', options)).toEqual([{ row: { name: 'Ada' }, byteOffset: 5 }])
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
