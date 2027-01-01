import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import os from 'node:os'
import { renameWhenFree } from '../../../src/actions/buildIndex/renameWhenFree'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/os/isWindows', () => {
  return { isWindows: vi.fn() }
})

const base = upath.toUnix(fs.mkdtempSync(upath.join(os.tmpdir(), 'renameWhenFree-')))
const from = upath.join(base, 'from')
const to = upath.join(base, 'to')

const held = (code = 'EPERM') => {
  return Object.assign(new Error(`${code}: held`), { code })
}

describe(renameWhenFree.name, () => {
  beforeEach(() => {
    vi.mocked(isWindows).mockReturnValue(true)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    fs.rmSync(to, { force: true })
  })
  afterAll(() => {
    fs.rmSync(base, { recursive: true, force: true })
  })

  it('should give any other failure at once', async () => {
    const rename = vi.spyOn(fs.promises, 'rename')
    await expect(renameWhenFree(upath.join(base, 'none'), to)).rejects.toThrow('ENOENT')
    expect(rename).toHaveBeenCalledOnce()
  })

  it('should give a failure of a held file at once where it is no Windows', async () => {
    vi.mocked(isWindows).mockReturnValue(false)
    const rename = vi.spyOn(fs.promises, 'rename').mockRejectedValue(held())
    await expect(renameWhenFree(from, to)).rejects.toThrow('EPERM')
    expect(rename).toHaveBeenCalledOnce()
  })

  describe('a file that another program holds', () => {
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

    it('should be given up after a minute', async () => {
      vi.spyOn(Date, 'now').mockReturnValueOnce(0).mockReturnValue(60_000)
      const rename = vi.spyOn(fs.promises, 'rename').mockRejectedValue(held())
      await expect(renameWhenFree(from, to)).rejects.toThrow('EPERM')
      expect(rename).toHaveBeenCalledOnce()
    })
  })
})
