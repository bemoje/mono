import { PAPER_MAX_BYTES } from '../pieces/paperJudging'
import type { RunGit } from '../git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isHiddenPaper } from '../pieces/paperJudging'
import { it } from 'vitest'
import { messageOf } from './helpers/assertions'
import os from 'node:os'
import path from 'node:path'
import { readPaperFile } from '../pieces/paperJudging'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { useTempRepo } from './helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()

describe(readPaperFile.name, () => {
  const git = (exitCode: number) => {
    return () => {
      throw Object.assign(new Error('x'), { exitCode })
    }
  }
  const [notIgnored, broken] = [git(1), git(128)]
  const folder = '.work/2026-12-05-w-1-alpha'
  const read = (file: string, run: RunGit = notIgnored) => {
    return readPaperFile(repo.path, file, { folder, run })
  }

  it("hides a path outside the repository, in git's folder, of secrets, in .work outside its piece's folder, behind a link, or ignored by git", () => {
    writeFileIn(repo.path, 'docs/a.md', 'doc')
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    fs.symlinkSync(path.join(repo.path, 'docs'), path.join(repo.path, folder, 'linked'), 'junction')
    const secrets = ['.env', `${folder}/.env`, `${folder}/.ENV.made-up`, 'a/.env.local/x.md']
    for (const file of secrets) {
      writeFileIn(repo.path, file, 'MADE_UP=1')
    }
    const outsideReason = 'is not a file inside the repository'
    const gitReason = "is in git's own folder"
    const secretsReason = 'is a file of secrets'
    const folderReason = "but not in its piece's folder"
    const refused: [string, string][] = [
      ['../x.md', outsideReason],
      [path.resolve(os.tmpdir(), 'elsewhere.md'), outsideReason],
      ['', outsideReason],
      ['.git/config', gitReason],
      ['a/.GIT/config', gitReason],
      ...secrets.map((file): [string, string] => {
        return [file, secretsReason]
      }),
      ['.work/work.db', folderReason],
      [`${folder}/../work.db`, folderReason],
      ['.work/2026-12-05-w-2-beta/a.md', folderReason],
    ]
    for (const [file, reason] of refused) {
      expect(read(file), file).toMatchObject({ refused: 'hidden', reason: expect.stringContaining(reason) })
    }
    expect(read(`${folder}/linked/a.md`)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('link'),
    })
    expect(read('docs/a.md', broken)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('ignored'),
    })
    expect([read(`${folder}/a.md`, broken), read('docs/a.md')]).toEqual([
      { text: 'paper', bytes: 5 },
      { text: 'doc', bytes: 3 },
    ])
  })

  it('gives no text of a file that is not there, too large or not text, and does not hide it', () => {
    writeFileIn(repo.path, `${folder}/big.md`, 'x'.repeat(PAPER_MAX_BYTES + 1))
    writeFileIn(repo.path, `${folder}/bin.md`, 'a\0b')
    const cases = [
      ['none.md', 'is not there'],
      ['big.md', 'larger than 256 KB'],
      ['bin.md', 'is not text'],
    ]
    for (const [name, reason] of cases) {
      const paper = read(`${folder}/${name}`)
      expect([paper, isHiddenPaper(paper)], name).toMatchObject([
        { refused: 'unreadable', reason: expect.stringContaining(reason) },
        false,
      ])
    }
  })

  it('hides, and never throws for, a path the app never makes or that cannot be judged: a colon, a NUL, too long', () => {
    for (const file of [`${folder}/a:b.md`, `${folder}/a\0b`, `${folder}/${'x'.repeat(40_000)}`]) {
      expect(read(file), file.slice(0, 40)).toMatchObject({ refused: 'hidden' })
    }
  })

  it('does not follow a link put in place of a folder between the judging and the opening', () => {
    writeFileIn(repo.path, `${folder}/sub/a.md`, 'paper')
    writeFileIn(repo.path, 'docs/a.md', 'MADE_UP=1')
    const open = fs.openSync
    const swapIn = vi.spyOn(fs, 'openSync').mockImplementationOnce((...args: Parameters<typeof fs.openSync>) => {
      fs.renameSync(path.join(repo.path, folder, 'sub'), path.join(repo.path, folder, 'old'))
      fs.symlinkSync(path.join(repo.path, 'docs'), path.join(repo.path, folder, 'sub'), 'junction')
      return open(...args)
    })
    try {
      expect(read(`${folder}/sub/a.md`)).toMatchObject({
        refused: 'hidden',
        reason: expect.stringContaining('changed'),
      })
    } finally {
      swapIn.mockRestore()
    }
  })

  it('hides a file with another name too: a hard link', () => {
    writeFileIn(repo.path, '.env', 'MADE_UP=1')
    fs.mkdirSync(path.join(repo.path, folder), { recursive: true })
    fs.linkSync(path.join(repo.path, '.env'), path.join(repo.path, folder, 'hard.md'))
    expect(read(`${folder}/hard.md`)).toMatchObject({
      refused: 'hidden',
      reason: expect.stringContaining('hard link'),
    })
  })

  it('hides a file whose file number is 0, as some shares give every file: it cannot be judged', () => {
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    const fstat = fs.fstatSync
    const noNumber = vi
      .spyOn(fs, 'fstatSync')
      .mockImplementationOnce((...args: Parameters<typeof fs.fstatSync>) => {
        return Object.assign(fstat(...args), { ino: 0n })
      })
    try {
      expect(read(`${folder}/a.md`)).toMatchObject({
        refused: 'hidden',
        reason: expect.stringContaining('cannot be judged'),
      })
    } finally {
      noNumber.mockRestore()
    }
  })

  it('gives no text of a file that cannot be read, and does not hide it or throw', () => {
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    for (const call of ['fstatSync', 'readSync'] as const) {
      const busy = vi.spyOn(fs, call).mockImplementationOnce(() => {
        throw Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY', syscall: 'read' })
      })
      try {
        expect(read(`${folder}/a.md`), call).toEqual({
          refused: 'unreadable',
          reason: `${folder}/a.md cannot be read`,
        })
      } finally {
        busy.mockRestore()
      }
    }
  })

  it('reads on until the whole file is read, where a read gives a part of it', () => {
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    const readSync = fs.readSync
    // The cast holds because readUpTo gives readSync the offset, length and position
    const inParts = ((fd: number, buffer: Buffer, offset: number, length: number, position: number) => {
      return readSync(fd, buffer, offset, Math.min(length, 2), position)
    }) as typeof fs.readSync
    const partly = vi.spyOn(fs, 'readSync').mockImplementation(inParts)
    try {
      expect(read(`${folder}/a.md`)).toEqual({ text: 'paper', bytes: 5 })
    } finally {
      partly.mockRestore()
    }
  })

  it('reads an empty file, and a file that shrank while it was read, as far as there is text', () => {
    writeFileIn(repo.path, `${folder}/empty.md`, '')
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    expect(read(`${folder}/empty.md`)).toEqual({ text: '', bytes: 0 })
    const readSync = fs.readSync
    // The cast holds because readUpTo gives readSync the offset, length and position
    const twoThenEnd = ((fd: number, buffer: Buffer, offset: number, _length: number, position: number) => {
      return readSync(fd, buffer, offset, 2, position)
    }) as typeof fs.readSync
    const shrunk = vi
      .spyOn(fs, 'readSync')
      .mockImplementationOnce(twoThenEnd)
      .mockImplementationOnce(() => {
        return 0
      })
    try {
      expect(read(`${folder}/a.md`)).toEqual({ text: 'pa', bytes: 2 })
    } finally {
      shrunk.mockRestore()
    }
  })

  it('gives the text when the file cannot be closed after it was read', () => {
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    const close = fs.closeSync
    const failing = vi.spyOn(fs, 'closeSync').mockImplementationOnce((fd: number) => {
      close(fd)
      throw Object.assign(new Error('EIO: i/o error'), { code: 'EIO', syscall: 'close' })
    })
    try {
      expect(read(`${folder}/a.md`)).toEqual({ text: 'paper', bytes: 5 })
    } finally {
      failing.mockRestore()
    }
  })

  it('throws an error of a wrong descriptor as a bug, not as a file that cannot be read', () => {
    writeFileIn(repo.path, `${folder}/a.md`, 'paper')
    const wrong = vi.spyOn(fs, 'readSync').mockImplementationOnce(() => {
      throw Object.assign(new Error('EBADF: bad file descriptor'), { code: 'EBADF', syscall: 'read' })
    })
    try {
      expect(messageOf(read, `${folder}/a.md`)).toBe('EBADF: bad file descriptor')
    } finally {
      wrong.mockRestore()
    }
  })

  it('throws an error that is no error of the file system, as a bug, rather than hide the path', () => {
    const bug = vi.spyOn(fs, 'lstatSync').mockImplementationOnce(() => {
      throw Object.assign(new TypeError('a bug'), { code: 'ERR_INVALID_ARG_TYPE' })
    })
    try {
      expect(messageOf(read, `${folder}/a.md`)).toBe('a bug')
    } finally {
      bug.mockRestore()
    }
  })

  describe.runIf(process.platform !== 'win32')('where a name may hold a backslash and a FIFO can be made', () => {
    it('gives no text of a FIFO, and does not wait for a writer to open it', () => {
      writeFileIn(repo.path, `${folder}/a.md`, 'paper')
      runProgramSync('mkfifo', [path.join(repo.path, folder, 'pipe.md')])
      expect(read(`${folder}/pipe.md`)).toMatchObject({
        refused: 'unreadable',
        reason: expect.stringContaining('not a regular file'),
      })
    })

    it('asks git of a file of the root whose name holds backslashes, which are no folders', () => {
      const file = `${folder.replaceAll('/', '\\')}\\a.md`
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
