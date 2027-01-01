import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { renameWhenFree } from '../../../src/actions/buildIndex/renameWhenFree'
import upath from 'upath'
import { vi } from 'vitest'

const base = upath.toUnix(fs.mkdtempSync(upath.join(os.tmpdir(), 'renameWhenFree-')))
const from = upath.join(base, 'from')
const to = upath.join(base, 'to')

const held = () => {
  return Object.assign(new Error('EPERM: held'), { code: 'EPERM' })
}

describe(renameWhenFree.name, () => {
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

  describe.runIf(process.platform === 'win32')('a file that another program holds', () => {
    it('should be tried again', async () => {
      fs.writeFileSync(from, 'text')
      vi.spyOn(fs.promises, 'rename').mockRejectedValueOnce(held())
      await renameWhenFree(from, to)
      expect(fs.readFileSync(to, 'utf8')).toBe('text')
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
