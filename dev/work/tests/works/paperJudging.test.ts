import type { RunGit } from '../../src/git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { readPaperFile } from '../../src/works/paperJudging'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()

describe(readPaperFile.name, () => {
  const git = (exitCode: number) => {
    return () => {
      throw Object.assign(new Error('x'), { exitCode })
    }
  }
  const [notIgnored, broken] = [git(1), git(128)]
  const directory = '.work/2026-12-05-w-1-alpha'
  const read = (file: string, run: RunGit = notIgnored) => {
    return readPaperFile(repo.path, file, { directory, run })
  }

  it("hides a path outside the repository, in git's directory, of secrets, in .work outside its work's directory, behind a link, or ignored by git", () => {
    writeFileIn(repo.path, 'docs/a.md', 'doc')
    writeFileIn(repo.path, `${directory}/a.md`, 'paper')
    fs.symlinkSync(path.join(repo.path, 'docs'), path.join(repo.path, directory, 'linked'), 'junction')
    const secrets = ['.env', `${directory}/.env`, `${directory}/.ENV.made-up`, 'a/.env.local/x.md']
    for (const file of secrets) {
      writeFileIn(repo.path, file, 'MADE_UP=1')
    }
    const outsideReason = 'is not a file inside the repository'
    const gitReason = "is in git's own directory"
    const secretsReason = 'is a file of secrets'
    const directoryReason = "but not in its work's directory"
    const refused: [string, string][] = [
      ['../x.md', outsideReason],
      [path.resolve(os.tmpdir(), 'elsewhere.md'), outsideReason],
      ['', outsideReason],
      ['.git/config', gitReason],
      ['a/.GIT/config', gitReason],
      ...secrets.map((file): [string, string] => {
        return [file, secretsReason]
      }),
      ['.work/work.db', directoryReason],
      [`${directory}/../work.db`, directoryReason],
      ['.work/2026-12-05-w-2-beta/a.md', directoryReason],
    ]
    for (const [file, reason] of refused) {
      expect(read(file), file).toMatchObject({ refused: 'hidden', reason: expect.stringContaining(reason) })
    }
    expect(read(`${directory}/linked/a.md`)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('link'),
    })
    expect(read('docs/a.md', broken)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('ignored'),
    })
    expect([read(`${directory}/a.md`, broken), read('docs/a.md')]).toEqual([
      { text: 'paper', bytes: 5 },
      { text: 'doc', bytes: 3 },
    ])
  })

  it('hides, and never throws for, a path the app never makes or that cannot be judged: a colon, a NUL, too long', () => {
    for (const file of [`${directory}/a:b.md`, `${directory}/a\0b`, `${directory}/${'x'.repeat(40_000)}`]) {
      expect(read(file), file.slice(0, 40)).toMatchObject({ refused: 'hidden' })
    }
  })

  it('does not follow a link put in place of a directory between the judging and the opening', () => {
    writeFileIn(repo.path, `${directory}/sub/a.md`, 'paper')
    writeFileIn(repo.path, 'docs/a.md', 'MADE_UP=1')
    const open = fs.openSync
    const swapIn = vi.spyOn(fs, 'openSync').mockImplementationOnce((...args: Parameters<typeof fs.openSync>) => {
      fs.renameSync(path.join(repo.path, directory, 'sub'), path.join(repo.path, directory, 'old'))
      fs.symlinkSync(path.join(repo.path, 'docs'), path.join(repo.path, directory, 'sub'), 'junction')
      return open(...args)
    })
    try {
      expect(read(`${directory}/sub/a.md`)).toMatchObject({
        refused: 'hidden',
        reason: expect.stringContaining('changed'),
      })
    } finally {
      swapIn.mockRestore()
    }
  })

  it('hides a file with another name too: a hard link', () => {
    writeFileIn(repo.path, '.env', 'MADE_UP=1')
    fs.mkdirSync(path.join(repo.path, directory), { recursive: true })
    fs.linkSync(path.join(repo.path, '.env'), path.join(repo.path, directory, 'hard.md'))
    expect(read(`${directory}/hard.md`)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('hard link'),
    })
  })

  it('hides a file whose file number is 0, as some shares give every file: it cannot be judged', () => {
    writeFileIn(repo.path, `${directory}/a.md`, 'paper')
    const fstat = fs.fstatSync
    const noNumber = vi
      .spyOn(fs, 'fstatSync')
      .mockImplementationOnce((...args: Parameters<typeof fs.fstatSync>) => {
        return Object.assign(fstat(...args), { ino: 0n })
      })
    try {
      expect(read(`${directory}/a.md`)).toMatchObject({
        refused: 'hidden',
        reason: expect.stringContaining('cannot be judged'),
      })
    } finally {
      noNumber.mockRestore()
    }
  })

  describe.runIf(process.platform !== 'win32')('where a name may hold a backslash and a FIFO can be made', () => {
    it('asks git of a file of the root whose name holds backslashes, which are no directories', () => {
      const file = `${directory.replaceAll('/', '\\')}\\a.md`
      writeFileIn(repo.path, file, 'MADE_UP=1')
      const ignored = () => {
        return ''
      }
      expect(read(file, ignored)).toMatchObject({ refused: 'hidden', reason: expect.stringContaining('ignored') })
    })
  })

  describe.runIf(process.platform === 'win32')('on Windows', () => {
    const writeSecrets = () => {
      for (const file of ['.env', '.git/config', '.work/work.db']) {
        writeFileIn(repo.path, file, 'MADE_UP=1')
      }
    }

    it('judges a path by the name Windows opens: a stream, another case, a trailing dot or space', () => {
      writeSecrets()
      const streams = ['.env::$DATA', '.ENV::$DATA', '.git::$INDEX_ALLOCATION/config']
      for (const file of [...streams, '.work::$INDEX_ALLOCATION/work.db', '.ENV', '.Git/config']) {
        expect(read(file), file).toMatchObject({ refused: 'hidden' })
      }
      for (const file of ['.env ', '.env .', '.git /config', '.git./config', '.work./work.db']) {
        expect('text' in read(file), file).toBe(false)
      }
    })

    it('judges a short 8.3 name by the long name it stands for; skipped where the volume makes none', (context) => {
      writeSecrets()
      if (!fs.existsSync(path.join(repo.path, 'ENV~1'))) {
        context.skip('this volume makes no 8.3 names')
      }
      for (const file of ['ENV~1', 'GIT~1/config', 'WORK~1/work.db']) {
        expect(read(file), file).toMatchObject({ refused: 'hidden' })
      }
    })
  })
})
