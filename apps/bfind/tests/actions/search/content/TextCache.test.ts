import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs/promises'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { TextCache } from '../../../../src/actions/search/content/TextCache'
import upath from 'upath'
import { vi } from 'vitest'

const dirpath = makeTempDir('text-cache', { 'a.txt': 'text' })
afterAll(() => {
  return removeWhenFree(dirpath)
})

describe(TextCache.name, () => {
  describe(TextCache.prototype.read.name, () => {
    it('should give the text of a file, and none of one that is not there or is a directory', async () => {
      const cache = new TextCache(1)
      expect(await cache.read(upath.join(dirpath, 'a.txt'))).toBe('text')
      expect(await cache.read(upath.join(dirpath, 'missing.txt'))).toBeNull()
      expect(await cache.read(dirpath)).toBeNull()
    })

    it('should pass over a file on a bad disk, and one larger than node reads', async () => {
      const errors = [
        Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO', syscall: 'read' }),
        Object.assign(new RangeError('File size is greater than 2 GiB'), { code: 'ERR_FS_FILE_TOO_LARGE' }),
      ]
      for (const error of errors) {
        const readFile = vi.spyOn(fs, 'readFile').mockRejectedValueOnce(error)
        try {
          expect(await new TextCache(1).read(upath.join(dirpath, 'a.txt'))).toBeNull()
        } finally {
          readFile.mockRestore()
        }
      }
    })

    it('should reject with what is no failure to read the file', async () => {
      const stat = vi.spyOn(fs, 'stat').mockRejectedValue(new TypeError('broken'))
      try {
        await expect(new TextCache(1).read(upath.join(dirpath, 'a.txt'))).rejects.toThrow('broken')
      } finally {
        stat.mockRestore()
      }
    })
  })
})
