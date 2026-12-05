import type { Logger } from '@bemoje/node/Logger'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixDashCharsAction } from './fix_dash_chars'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { replaceDashChars } from './fix_dash_chars'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { vi } from 'vitest'

const dash = String.fromCharCode(8212)

/** A git repo in a temporary folder, with the files given and the .gitignore of a repo like this one. */
function createRepo(files: Record<string, string | Buffer>) {
  const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-dash-chars-')))
  runProgramSync('git', ['init', '-q'], { cwd: dir })
  fs.outputFileSync(
    upath.join(dir, '.gitignore'),
    'node_modules/\n.dist/\n**/dist/\n*.temp.*\n.claude/worktrees/\n'
  )
  for (const [file, content] of Object.entries(files)) {
    fs.outputFileSync(upath.join(dir, file), content)
  }
  return dir
}

describe(fixDashCharsAction.name, () => {
  it('should replace the em dashes in the files, but not in what is built or installed', async () => {
    const files = [
      'src/a.ts',
      'libs/x/dist/lib/index.js.map',
      '.dist/libs/x/lib/index.js.map',
      '.dist/coverage/index.html',
      'node_modules/pkg/index.js',
      'libs/x/node_modules/y.js',
    ]
    const dir = createRepo(Object.fromEntries(files.map((file) => [file, `a ${dash} b`])))
    try {
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      expect(fs.readFileSync(upath.join(dir, 'src/a.ts'), 'utf8')).toBe('a - b')
      for (const file of files.slice(1)) {
        expect(fs.readFileSync(upath.join(dir, file), 'utf8')).toBe(`a ${dash} b`)
      }
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should fix the files of the repo in a dot folder, also when git does not track them yet', async () => {
    const dir = createRepo({ '.changeset/one.md': `a ${dash} b`, '.claude/commands/commit.md': `a ${dash} b` })
    try {
      runProgramSync('git', ['add', '.claude'], { cwd: dir })
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      expect(fs.readFileSync(upath.join(dir, '.changeset/one.md'), 'utf8')).toBe('a - b')
      expect(fs.readFileSync(upath.join(dir, '.claude/commands/commit.md'), 'utf8')).toBe('a - b')
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should leave alone what git ignores: local files, and the checkouts in .claude/worktrees', async () => {
    const files = ['notes.temp.md', '.claude/worktrees/wt/src/a.ts']
    const dir = createRepo(Object.fromEntries(files.map((file) => [file, `a ${dash} b`])))
    try {
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      for (const file of files) {
        expect(fs.readFileSync(upath.join(dir, file), 'utf8')).toBe(`a ${dash} b`)
      }
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should leave a file that is not UTF-8 text as it is, byte for byte, also when it holds the bytes of an em dash', async () => {
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, ...Buffer.from(dash), 0x00, 0x01])
    const dir = createRepo({ 'img.png': image, 'zero.bin': Buffer.from(`a ${dash}\0`) })
    try {
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      expect(fs.readFileSync(upath.join(dir, 'img.png')).equals(image)).toBe(true)
      expect(fs.readFileSync(upath.join(dir, 'zero.bin'), 'utf8')).toBe(`a ${dash}\0`)
    } finally {
      fs.removeSync(dir)
    }
  })

  it('should fix only the files it is given, skip one that is not there, and say which it changed', async () => {
    const dir = createRepo({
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
    const dir = createRepo({ 'a.md': `a ${dash} b`, 'b.md': `b ${dash} c`, 'c.md': 'no dash' })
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

  it('should skip a file that git tracks but that is deleted from the folder', async () => {
    const dir = createRepo({ 'gone.md': 'gone\n', 'kept.md': `a ${dash} b` })
    try {
      runProgramSync('git', ['add', '.'], { cwd: dir })
      fs.removeSync(upath.join(dir, 'gone.md'))
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      expect(fs.readFileSync(upath.join(dir, 'kept.md'), 'utf8')).toBe('a - b')
    } finally {
      fs.removeSync(dir)
    }
  })
})
