import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'
import { walkDirectory } from '../src/walkDirectory'
import type { WalkDirectoryOptions } from '../src/types/WalkDirectoryOptions'

const base = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'walkDirectory-'))))
for (const filepath of ['tree/a.txt', 'tree/sub/b.txt', 'tree/sub/deep/c.txt', 'outside/d.txt']) {
  fs.mkdirSync(upath.dirname(upath.join(base, filepath)), { recursive: true })
  fs.writeFileSync(upath.join(base, filepath), '')
}
// two names of one file
fs.linkSync(`${base}/tree/a.txt`, `${base}/tree/sub/a.txt`)

fs.mkdirSync(`${base}/links/dir/dir`, { recursive: true })
linkTo('outside', 'links/dir/out')
linkTo('links', 'links/dir/dir/up')
linkTo('gone', 'links/dead')
linkTo('links/loop-b', 'links/loop-a')
linkTo('links/loop-a', 'links/loop-b')

/** A junction needs no rights on Windows. Elsewhere the type is ignored: a symlink is made. */
function linkTo(target: string, linkpath: string) {
  fs.symlinkSync(upath.join(base, target), upath.join(base, linkpath), 'junction')
}

/** Makes every call of the method fail for the path, as for what there is no right to. */
function failFsCall(method: 'lstatSync' | 'readdirSync' | 'statSync', failingPath: string, code: string) {
  const call = fs[method] as (...args: unknown[]) => unknown
  vi.spyOn(fs, method).mockImplementation(((fspath: string, ...rest: unknown[]) => {
    if (upath.resolve(fspath) === failingPath) {
      throw Object.assign(new Error(code), { code })
    }
    return call(fspath, ...rest)
  }) as never)
}

/** The paths that a walk of the directory gives, as names below the temp directory, sorted. */
function walk(dirpath: string, options: WalkDirectoryOptions = {}): string[] {
  return walkDirectory(`${base}/${dirpath}`, { ...options, stats: false })
    .map((fspath) => {
      return fspath.slice(base.length + 1)
    })
    .sort()
}

describe(walkDirectory.name, () => {
  afterAll(() => {
    return fs.rmSync(base, { recursive: true, force: true })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  const TREE = [
    'tree/a.txt',
    'tree/sub',
    'tree/sub/a.txt',
    'tree/sub/b.txt',
    'tree/sub/deep',
    'tree/sub/deep/c.txt',
  ]

  it('examples', () => {
    expect(() => {
      const files = walkDirectory(`${base}/outside`, { only: 'files' })
      assert.deepStrictEqual(files, [`${base}/outside/d.txt`], 'files')
    }).not.toThrow()
  })

  it('should give every path below it, also each name of a file that has two', () => {
    expect(walk('tree')).toEqual(TREE)
    expect(walk('tree', { ignoreInodes: false })).toEqual(TREE)
  })

  it('should give a directory before what is in it, and take a path with backslashes', () => {
    const paths = walkDirectory(`${base}\\tree\\sub\\deep\\..`, {})
    expect(paths.indexOf(`${base}/tree/sub/deep`)).toBeLessThan(paths.indexOf(`${base}/tree/sub/deep/c.txt`))
  })

  it('should give the stats of each path when asked to', () => {
    const [[fspath, stats]] = walkDirectory(`${base}/outside`, { stats: true })
    expect(fspath).toBe(`${base}/outside/d.txt`)
    expect(stats.isFile()).toBe(true)
  })

  it('should give only the files or only the directories', () => {
    expect(walk('tree', { only: 'directories' })).toEqual(['tree/sub', 'tree/sub/deep'])
    expect(walk('tree', { only: 'files' })).toEqual(
      TREE.filter((name) => {
        return name.endsWith('.txt')
      })
    )
  })

  it('should go no deeper than the depth allows', () => {
    expect(walk('tree', { maxDepth: 1 })).toEqual(['tree/a.txt', 'tree/sub'])
  })

  it('should leave out what is in a directory that the filter refuses, but not the directory', () => {
    const asked: string[] = []
    const filter = (dirpath: string, basename: string) => {
      asked.push(`${dirpath.slice(base.length + 1)} ${basename}`)
      return basename !== 'deep'
    }
    expect(walk('tree', { filter })).toEqual(TREE.slice(0, -1))
    expect(asked.sort()).toEqual(['tree tree', 'tree/sub sub', 'tree/sub/deep deep'])
  })

  it('should give the path itself when it is no directory', () => {
    expect(walk('outside/d.txt')).toEqual(['outside/d.txt'])
  })

  it('should throw when the directory itself is not there or cannot be read', () => {
    expect(() => {
      walk('nosuch')
    }).toThrow('ENOENT')
    failFsCall('readdirSync', `${base}/tree`, 'EPERM')
    expect(() => {
      walk('tree')
    }).toThrow('EPERM')
  })

  it('should leave out what cannot be read below it', () => {
    failFsCall('lstatSync', `${base}/tree/a.txt`, 'EACCES')
    failFsCall('readdirSync', `${base}/tree/sub`, 'EPERM')
    expect(walk('tree')).toEqual(['tree/sub'])
  })

  it('should throw for a failure below it that is not expected', () => {
    failFsCall('lstatSync', `${base}/tree/a.txt`, 'EIO')
    expect(() => {
      walk('tree')
    }).toThrow('EIO')
  })

  describe('links', () => {
    const LINKS = [
      'links/dead',
      'links/dir',
      'links/dir/dir',
      'links/dir/dir/up',
      'links/dir/out',
      'links/loop-a',
      'links/loop-b',
    ]

    it('should not be followed unless asked to', () => {
      expect(walk('links')).toEqual(LINKS)
    })

    it('should be followed to every path once, though they lead in a circle or nowhere', () => {
      const everyPath = [...LINKS, 'links', 'outside', 'outside/d.txt'].sort()
      expect(walk('links', { followSymlinks: true })).toEqual(everyPath)
      expect(walk('links', { followSymlinks: true, maxDepth: 9 })).toEqual(everyPath)
    })

    it('should list a directory again where a link leads to it higher up than it was found', () => {
      // `up` is at the limit when the walk reaches it through `dir`
      expect(walk('links/dir', { followSymlinks: true, maxDepth: 3 })).toContain('links/dir/dir')
      expect(walk('links', { followSymlinks: true, maxDepth: 1 })).toEqual([
        'links/dead',
        'links/dir',
        'links/loop-a',
        'links/loop-b',
      ])
    })
  })
})
