import type { Logger } from '@bemoje/node/Logger'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { replaceDashChars } from '../commands/fix_dash_chars'
import upath from 'upath'
import { vi } from 'vitest'

const dash = String.fromCharCode(8212)

/** A temporary folder with the files given. */
function createFolder(files: Record<string, string | Buffer>) {
  const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-dash-chars-')))
  for (const [file, content] of Object.entries(files)) {
    fs.outputFileSync(upath.join(dir, file), content)
  }
  return dir
}

describe(replaceDashChars.name, () => {
  it('should leave a file that is not UTF-8 text as it is, byte for byte, also when it holds the bytes of an em dash', async () => {
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, ...Buffer.from(dash), 0x00, 0x01])
    const dir = createFolder({ 'img.png': image, 'zero.bin': Buffer.from(`a ${dash}\0`) })
    try {
      const changed = await replaceDashChars(
        ['img.png', 'zero.bin'],
        { info: vi.fn() } as unknown as Logger,
        dir,
        {
          isFix: true,
        }
      )
      expect(changed).toEqual([])
      expect(fs.readFileSync(upath.join(dir, 'img.png')).equals(image)).toBe(true)
      expect(fs.readFileSync(upath.join(dir, 'zero.bin'), 'utf8')).toBe(`a ${dash}\0`)
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should fix only the files it is given, skip one that is not there or is a folder, and say which it changed', async () => {
    const dir = createFolder({
      'a.md': `a ${dash} b`,
      'b.md': `b ${dash} c`,
      'c.md': 'no dash',
      'node_modules/x.js': dash,
    })
    try {
      const info = vi.fn()
      const changed = await replaceDashChars(
        ['c.md', 'a.md', 'gone.md', 'node_modules'],
        { info } as unknown as Logger,
        dir,
        { isFix: true }
      )
      expect(changed).toEqual(['a.md'])
      expect(fs.readFileSync(upath.join(dir, 'a.md'), 'utf8')).toBe('a - b')
      expect(fs.readFileSync(upath.join(dir, 'b.md'), 'utf8')).toBe(`b ${dash} c`)
      expect(info).toHaveBeenCalledWith('Replaced bad dash char in a.md')
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should only check without isFix: change nothing, and fail once naming every file with an em dash', async () => {
    const dir = createFolder({ 'a.md': `a ${dash} b`, 'b.md': `b ${dash} c`, 'c.md': 'no dash' })
    try {
      const info = vi.fn()
      const error = vi.fn()
      const logger = { info, error } as unknown as Logger
      await expect(
        replaceDashChars(['a.md', 'b.md', 'c.md'], logger, dir, { isFix: false })
      ).rejects.toMatchObject({
        message: 'These files have an em dash:\na.md\nb.md',
      })
      expect(fs.readFileSync(upath.join(dir, 'a.md'), 'utf8')).toBe(`a ${dash} b`)
      expect(fs.readFileSync(upath.join(dir, 'b.md'), 'utf8')).toBe(`b ${dash} c`)
      expect(info).not.toHaveBeenCalled()
      // Printed too: the summary of a run shows the first line of the message only
      expect(error.mock.calls).toEqual([['a.md'], ['b.md']])
      expect(await replaceDashChars(['c.md'], logger, dir, { isFix: false })).toEqual([])
    } finally {
      fs.removeSync(dir)
    }
  })
})
