import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs/promises'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { TextCache } from '../../../../src/actions/search/content/TextCache'
import upath from 'upath'
import { vi } from 'vitest'

const dirpath = makeTempDir('text-cache', { 'a.txt': 'text' })

describe(TextCache.name, () => {
  describe(TextCache.prototype.read.name, () => {
    it('should give the text of a file, and none of one that is not there or is a directory', async () => {
      const cache = new TextCache(1)
      expect(await cache.read(upath.join(dirpath, 'a.txt'))).toBe('text')
      expect(await cache.read(upath.join(dirpath, 'missing.txt'))).toBeNull()
      expect(await cache.read(dirpath)).toBeNull()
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
