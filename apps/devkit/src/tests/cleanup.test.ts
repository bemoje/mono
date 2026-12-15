import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { afterEach } from 'vitest'
import { cleanupAction } from '../commands/cleanup'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

const dash = String.fromCharCode(8212)

describe(cleanupAction.name, () => {
  const dirs: string[] = []
  afterEach(() => {
    vi.restoreAllMocks()
    return dirs.splice(0).forEach((dir) => {
      return fs.removeSync(dir)
    })
  })

  /**
   * A git repo in a temporary folder with the files given, and one lib and one app as its workspaces. It is the repo
   * root of the code under test.
   */
  function createRepo(files: Record<string, string | Buffer> = {}) {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'cleanup-')))
    dirs.push(root)
    runProgramSync('git', ['init', '--quiet'], { cwd: root })
    const all = {
      'package.json': JSON.stringify({ name: 'root', workspaces: ['libs/*', 'apps/*'] }),
      'libs/a/package.json': JSON.stringify({ name: '@clean/a' }),
      'libs/a/src/one.ts': 'export const one = 1\n',
      'apps/x/package.json': JSON.stringify({ name: '@clean/x' }),
      ...files,
    }
    for (const [file, content] of Object.entries(all)) {
      fs.outputFileSync(upath.join(root, file), content)
    }
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    return root
  }

  function createLogger() {
    const logger: ConsoleLike = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
    return logger
  }

  /** Runs the command, after it is sure that the repo root it finds is a temporary folder: it deletes and rewrites. */
  async function runCleanup(root: string, logger: ConsoleLike = createLogger()) {
    const isTemporary = upath.normalize(root).startsWith(upath.normalize(os.tmpdir()))
    if (!isTemporary || getRepoRootDirpath() !== root) {
      throw new Error(`The command would run in ${getRepoRootDirpath()}, not in the temporary repo ${root}`)
    }
    await cleanupAction({ logger })
    return logger
  }

  function readText(root: string, file: string) {
    return fs.readFileSync(upath.join(root, file), 'utf8')
  }

  function exists(root: string, file: string) {
    return fs.existsSync(upath.join(root, file))
  }

  function git(root: string, ...args: string[]) {
    runProgramSync('git', args, { cwd: root })
  }

  it('should delete the empty files, replace the em dashes, and only then write the lib indexes', async () => {
    const root = createRepo({
      'libs/a/src/empty.ts': '',
      'libs/a/src/dash.ts': `export const dash = 'a ${dash} b'\n`,
    })

    const logger = await runCleanup(root)

    expect(vi.mocked(logger.log).mock.calls).toEqual([
      ['libs/a/src/empty.ts', '(deleted)'],
      ['libs/a/src/dash.ts', '(edited)'],
      ['libs/a/package.json'],
      ['libs/a/src/index.ts'],
      ['libs/a/src/tests/index.test.ts'],
    ])
    expect(readText(root, 'libs/a/src/dash.ts')).toBe("export const dash = 'a - b'\n")
    expect(readText(root, 'libs/a/src/index.ts')).toBe(
      "export { dash } from './dash'\nexport { one } from './one'\n"
    )
  })

  it('should write no index that exports a file the same run deleted', async () => {
    const root = createRepo({
      'libs/a/src/empty.ts': '',
      'libs/a/src/index.ts': "export { empty } from './empty'\nexport { one } from './one'\n",
    })

    await runCleanup(root)

    expect(exists(root, 'libs/a/src/empty.ts')).toBe(false)
    expect(readText(root, 'libs/a/src/index.ts')).toBe("export { one } from './one'\n")
    expect(readText(root, 'libs/a/package.json')).not.toContain('empty')
  })

  it('should delete the empty files of the workspaces only, not one outside them, in node_modules or in dist', async () => {
    const root = createRepo({
      'libs/a/src/empty.ts': '',
      'libs/a/.empty': '',
      'apps/x/empty.txt': '',
      'libs/a/node_modules/dep/empty.js': '',
      'libs/a/dist/empty.js': '',
      'apps/x/dist/empty.js': '',
      'docs/empty.md': '',
      'empty.txt': '',
    })

    await runCleanup(root)

    expect(
      ['libs/a/src/empty.ts', 'libs/a/.empty', 'apps/x/empty.txt'].map((file) => {
        return exists(root, file)
      })
    ).toEqual([false, false, false])
    expect(
      [
        'libs/a/node_modules/dep/empty.js',
        'libs/a/dist/empty.js',
        'apps/x/dist/empty.js',
        'docs/empty.md',
        'empty.txt',
      ].map((file) => {
        return exists(root, file)
      })
    ).toEqual([true, true, true, true, true])
  })

  it('should replace the em dash with a hyphen in every file git lists, also outside the workspaces', async () => {
    const root = createRepo({
      'README.md': `a ${dash} b ${dash} c\n`,
      'docs/tracked.md': `tracked ${dash}\n`,
      'docs/untracked.md': `${dash} untracked\n`,
      'libs/a/src/one.ts': `export const one = 1 // ${dash}\n`,
      'ignored/note.md': `ignored ${dash}\n`,
      '.gitignore': 'ignored/\n',
    })
    git(root, 'add', 'docs/tracked.md')

    const logger = await runCleanup(root)

    expect(readText(root, 'README.md')).toBe('a - b - c\n')
    expect(readText(root, 'docs/tracked.md')).toBe('tracked -\n')
    expect(readText(root, 'docs/untracked.md')).toBe('- untracked\n')
    expect(readText(root, 'libs/a/src/one.ts')).toBe('export const one = 1 // -\n')
    expect(readText(root, 'ignored/note.md')).toBe(`ignored ${dash}\n`)
    const edited = vi
      .mocked(logger.log)
      .mock.calls.filter(([, what]) => {
        return what === '(edited)'
      })
      .map(([file]) => {
        return file
      })
    expect(edited.sort()).toEqual(['README.md', 'docs/tracked.md', 'docs/untracked.md', 'libs/a/src/one.ts'])
  })

  it('should skip a file that git lists and that is not on disk, and a folder', async () => {
    const root = createRepo({ 'docs/gone.md': `gone ${dash}\n`, 'docs/here.md': `here ${dash}\n` })
    git(root, 'add', 'docs/gone.md')
    fs.removeSync(upath.join(root, 'docs/gone.md'))
    // git lists a submodule as the path of a folder
    git(root, 'update-index', '--add', '--cacheinfo', `160000,${'a'.repeat(40)},vendor/sub`)
    fs.ensureDirSync(upath.join(root, 'vendor/sub'))
    expect(runProgramSync('git', ['ls-files', '-z'], { cwd: root }).stdout.split('\0')).toEqual(
      expect.arrayContaining(['docs/gone.md', 'vendor/sub'])
    )

    const logger = await runCleanup(root)

    expect(exists(root, 'docs/gone.md')).toBe(false)
    expect(exists(root, 'vendor/sub')).toBe(true)
    expect(readText(root, 'docs/here.md')).toBe('here -\n')
    expect(vi.mocked(logger.log).mock.calls).toContainEqual(['docs/here.md', '(edited)'])
  })

  it('should fail on any other error than a file that is not there', async () => {
    const root = createRepo({ 'docs/a.md': `a ${dash}\n` })
    const denied = Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' })
    vi.spyOn(fs, 'readFile').mockImplementation(async () => {
      throw denied
    })

    await expect(runCleanup(root)).rejects.toBe(denied)

    vi.restoreAllMocks()
    expect(readText(root, 'docs/a.md')).toBe(`a ${dash}\n`)
    expect(exists(root, 'libs/a/src/index.ts')).toBe(false)
  })

  it('should handle a path with a character outside ASCII, as git lists it with -z', async () => {
    const root = createRepo({
      'docs/ünï 日本.md': `a ${dash}\n`,
      'docs/éé.md': `b ${dash}\n`,
      'docs/empty-å.txt': '',
    })
    git(root, 'add', 'docs/éé.md')

    const logger = await runCleanup(root)

    expect(readText(root, 'docs/ünï 日本.md')).toBe('a -\n')
    expect(readText(root, 'docs/éé.md')).toBe('b -\n')
    expect(vi.mocked(logger.log).mock.calls).toContainEqual(['docs/ünï 日本.md', '(edited)'])
  })

  it('should leave a file that is not UTF-8 text unchanged', async () => {
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, ...Buffer.from(dash), 0x00, 0x01])
    const withZero = Buffer.from(`a ${dash}\0`)
    const latin1 = Buffer.concat([Buffer.from([0xe9]), Buffer.from(` ${dash}`)])
    const root = createRepo({ 'img.png': image, 'zero.bin': withZero, 'latin1.txt': latin1 })

    const logger = await runCleanup(root)

    expect(fs.readFileSync(upath.join(root, 'img.png')).equals(image)).toBe(true)
    expect(fs.readFileSync(upath.join(root, 'zero.bin')).equals(withZero)).toBe(true)
    expect(fs.readFileSync(upath.join(root, 'latin1.txt')).equals(latin1)).toBe(true)
    expect(
      vi.mocked(logger.log).mock.calls.filter(([, what]) => {
        return what === '(edited)'
      })
    ).toEqual([])
  })

  it('should leave a file with no em dash unchanged and name only the files it edited or deleted', async () => {
    const root = createRepo({ 'docs/plain.md': 'no dash - here\n' })
    await runCleanup(root)
    const plainModifiedAt = fs.statSync(upath.join(root, 'docs/plain.md')).mtimeMs
    fs.outputFileSync(upath.join(root, 'libs/a/src/empty.ts'), '')
    fs.outputFileSync(upath.join(root, 'docs/dash.md'), `${dash}\n`)

    const logger = await runCleanup(root, createLogger())

    expect(vi.mocked(logger.log).mock.calls).toEqual([
      ['libs/a/src/empty.ts', '(deleted)'],
      ['docs/dash.md', '(edited)'],
    ])
    expect(readText(root, 'docs/plain.md')).toBe('no dash - here\n')
    expect(fs.statSync(upath.join(root, 'docs/plain.md')).mtimeMs).toBe(plainModifiedAt)
    expect((await runCleanup(root)).log).not.toHaveBeenCalled()
  })
})
