import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { removeWhenFree } from '../src/removeWhenFree'
import { renameWhenFree } from '../src/renameWhenFree'
import upath from 'upath'
import { vi } from 'vitest'

const base = upath.toUnix(fs.mkdtempSync(upath.join(os.tmpdir(), 'renameWhenFree-')))
const from = upath.join(base, 'from')
const to = upath.join(base, 'to')

const original = Object.getOwnPropertyDescriptor(process, 'platform')!

function pretendPlatform(platform: NodeJS.Platform) {
  Object.defineProperty(process, 'platform', { ...original, value: platform })
}

const held = (code = 'EPERM') => {
  return Object.assign(new Error(`${code}: held`), { code })
}

describe(renameWhenFree.name, () => {
  beforeEach(() => {
    pretendPlatform('win32')
  })
  afterEach(() => {
    Object.defineProperty(process, 'platform', original)
    vi.restoreAllMocks()
    fs.rmSync(to, { force: true })
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should give any other failure at once', async () => {
    const rename = vi.spyOn(fs.promises, 'rename')
    await expect(renameWhenFree(upath.join(base, 'none'), to)).rejects.toThrow('ENOENT')
    expect(rename).toHaveBeenCalledOnce()
  })

  it('should give a failure of a held file at once where it is no Windows', async () => {
    pretendPlatform('linux')
    const rename = vi.spyOn(fs.promises, 'rename').mockRejectedValue(held())
    await expect(renameWhenFree(from, to)).rejects.toThrow('EPERM')
    expect(rename).toHaveBeenCalledOnce()
  })

  describe('a file that another process holds', () => {
    it.each(['EACCES', 'EPERM', 'EBUSY'])('should be tried again (%s)', async (code) => {
      fs.writeFileSync(from, 'text')
      vi.spyOn(fs.promises, 'rename').mockRejectedValueOnce(held(code))
      await renameWhenFree(from, to)
      expect(fs.readFileSync(to, 'utf8')).toBe('text')
    })

    it('should be waited for longer each time, until it is free', async () => {
      fs.writeFileSync(from, 'text')
      const rename = vi.spyOn(fs.promises, 'rename')
      for (let i = 0; i < 6; i++) {
        rename.mockRejectedValueOnce(held())
      }
      const start = performance.now()
      await renameWhenFree(from, to)
      expect(rename).toHaveBeenCalledTimes(7)
      // 0, 10, 20 to 50 ms, and a timer can be early by a little
      expect(performance.now() - start).toBeGreaterThan(130)
    })

    it('should be given up when there is a file where it goes', async () => {
      fs.writeFileSync(to, '')
      const rename = vi.spyOn(fs.promises, 'rename').mockRejectedValue(held())
      await expect(renameWhenFree(from, to)).rejects.toThrow('EPERM')
      expect(rename).toHaveBeenCalledOnce()
    })

    it.each([
      ['a minute', undefined, 60_000],
      ['the limit', { timeoutMs: 300 }, 300],
    ])('should be given up after %s', async (_limit, options, elapsedMs) => {
      vi.spyOn(Date, 'now').mockReturnValueOnce(0).mockReturnValue(elapsedMs)
      const rename = vi.spyOn(fs.promises, 'rename').mockRejectedValue(held())
      await expect(renameWhenFree(from, to, options)).rejects.toThrow('EPERM')
      expect(rename).toHaveBeenCalledOnce()
    })
  })
})
