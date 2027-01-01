import { afterEach } from 'vitest'
import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { downloadFile } from '../src/downloadFile'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '../src/removeWhenFree'

const url = 'https://example.com/file.txt'

describe(downloadFile.name, () => {
  let dirpath: string
  let filepath: string

  beforeEach(async () => {
    dirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'downloadFile-'))
    filepath = upath.join(dirpath, 'file.txt')
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    await removeWhenFree(dirpath)
  })

  it('examples', async () => {
    respondWith(new Response('content'))
    await expect(
      (async () => {
        assert.strictEqual(await downloadFile({ url, filepath }), filepath)
      })()
    ).resolves.not.toThrow()
  })

  describe('success', () => {
    it('should write the body of the url and return the filepath as given', async () => {
      const fetch = respondWith(new Response('content'))
      const filepathAsGiven = `${dirpath}/./file.txt`

      expect(await downloadFile({ url, filepath: filepathAsGiven })).toBe(filepathAsGiven)
      expect(fetch).toHaveBeenCalledWith(url)
      expect(await fs.readFile(filepath, 'utf8')).toBe('content')
      expect(await fs.readdir(dirpath)).toEqual(['file.txt'])
    })

    it('should replace an existing file', async () => {
      await fs.writeFile(filepath, 'a longer old content')
      respondWith(new Response('new'))

      expect(await downloadFile({ url, filepath })).toBe(filepath)
      expect(await fs.readFile(filepath, 'utf8')).toBe('new')
    })

    it('should make the missing parent directories', async () => {
      const nested = upath.join(dirpath, 'a', 'b', 'file.txt')
      respondWith(new Response('content'))

      expect(await downloadFile({ url, filepath: nested })).toBe(nested)
      expect(await fs.readFile(nested, 'utf8')).toBe('content')
    })

    it('should write an empty file for an empty body', async () => {
      respondWith(new Response(null))

      expect(await downloadFile({ url, filepath })).toBe(filepath)
      expect(await fs.readFile(filepath, 'utf8')).toBe('')
    })

    it('should write to a name as long as a name can nearly be', async () => {
      const longNamed = upath.join(dirpath, 'n'.repeat(230))
      respondWith(new Response('content'))

      expect(await downloadFile({ url, filepath: longNamed })).toBe(longNamed)
      expect(await fs.readFile(longNamed, 'utf8')).toBe('content')
    })
  })

  describe('failure', () => {
    beforeEach(async () => {
      await fs.writeFile(filepath, 'old')
    })

    async function expectFailure(message: string | RegExp, target = filepath) {
      const result = await downloadFile({ url, filepath: target })
      assert(result instanceof Error)
      expect(result.message).toMatch(message)
      expect(await fs.readFile(filepath, 'utf8')).toBe('old')
      expect(await fs.readdir(dirpath, { recursive: true })).not.toContainEqual(
        expect.stringContaining('.partial')
      )
    }

    it('should return an Error for a status that is not 200, and cancel the body', async () => {
      const cancel = vi.fn()
      respondWith(new Response(new ReadableStream({ cancel }), { status: 404 }))

      await expectFailure('Status code: 404')
      expect(cancel).toHaveBeenCalled()
    })

    it('should return an Error for a status that is not 200 and has no body', async () => {
      respondWith(new Response(null, { status: 204 }))

      await expectFailure('Status code: 204')
    })

    it('should return the Error that fetch rejects with', async () => {
      const error = new Error('offline')
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error))

      expect(await downloadFile({ url, filepath })).toBe(error)
      await expectFailure('offline')
    })

    it('should return an Error for a rejection that is no Error', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue('offline'))

      await expectFailure('offline')
    })

    it('should return the Error of a body that errors midway', async () => {
      let isStarted = false
      const body = new ReadableStream({
        pull(controller) {
          if (isStarted) {
            controller.error(new Error('broken'))
          } else {
            controller.enqueue(new TextEncoder().encode('partial content'))
            isStarted = true
          }
        },
      })
      respondWith(new Response(body))

      await expectFailure('broken')
    })

    it('should return an Error for a directory that is not empty, and keep its content', async () => {
      const directory = upath.join(dirpath, 'directory')
      await fs.outputFile(upath.join(directory, 'child.txt'), 'child')
      respondWith(new Response('content'))

      await expectFailure(/./, directory)
      expect(await fs.readFile(upath.join(directory, 'child.txt'), 'utf8')).toBe('child')
    })

    it('should return an Error for a parent that is a file, and cancel the body', async () => {
      const cancel = vi.fn()
      respondWith(new Response(new ReadableStream({ cancel })))

      await expectFailure(/./, upath.join(filepath, 'child.txt'))
      expect(cancel).toHaveBeenCalled()
    })

    it('should return an Error for a filepath that no file can have', async () => {
      respondWith(new Response('content'))

      await expectFailure(/null bytes/, upath.join(dirpath, 'a\0b', 'file.txt'))
    })

    it('should return the Error of the download when the partial file cannot be removed', async () => {
      vi.spyOn(fs, 'remove').mockRejectedValueOnce(new Error('locked'))
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

      await expectFailure('offline')
    })
  })
})

function respondWith(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetch)
  return fetch
}
