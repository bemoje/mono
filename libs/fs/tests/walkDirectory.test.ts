import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '../src/removeWhenFree'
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
      throw Object.assign(new Error(code), { code, syscall: method })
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
    return removeWhenFree(base)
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

  it('should leave out below it whatever the file system fails, as a bad sector', () => {
    failFsCall('lstatSync', `${base}/tree/a.txt`, 'EIO')
    expect(walk('tree')).toEqual(TREE.slice(1))
  })

  it('should throw what is no failure of the file system', () => {
    const filter = () => {
      throw new TypeError('a bug')
    }
    expect(() => {
      walk('tree', { filter })
    }).toThrow('a bug')
  })

  it('should not go into a directory that it is in already, as a volume mounted inside itself', () => {
    const [{ ino }, root] = [fs.lstatSync(`${base}/tree`), fs.statSync(`${base}/tree`, { bigint: true })]
    const [lstatSync, statSync] = [fs.lstatSync, fs.statSync] as ((...args: unknown[]) => object)[]
    const isMounted = (fspath: unknown) => {
      return upath.toUnix(String(fspath)) === `${base}/tree/sub/deep`
    }
    vi.spyOn(fs, 'lstatSync').mockImplementation(((...args: unknown[]) => {
      const stats = lstatSync(...args)
      return isMounted(args[0]) ? Object.assign(stats, { ino }) : stats
    }) as never)
    vi.spyOn(fs, 'statSync').mockImplementation(((...args: unknown[]) => {
      return isMounted(args[0]) ? root : statSync(...args)
    }) as never)
    expect(walk('tree')).toEqual(TREE.slice(0, -1))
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

    it.runIf(process.platform === 'win32')(
      'should give a path once, as the directory walked is written, in whatever case that is',
      () => {
        const root = `${base}/LINKS`
        const paths = walkDirectory(root, { followSymlinks: true }).filter((fspath) => {
          return fspath.toLowerCase().startsWith(`${root}/`.toLowerCase())
        })
        expect(paths.sort()).toEqual(
          LINKS.map((name) => {
            return root + name.slice('links'.length)
          })
        )
      }
    )

    it('should give the paths as written of what leads to the root of a file system', () => {
      // the root is not walked: what is listed is the directory of the test
      vi.spyOn(fs.realpathSync, 'native').mockReturnValueOnce(path.parse(path.resolve(base)).root)
      expect(walk('outside', { followSymlinks: true })).toEqual(['outside/d.txt'])
    })

    it('should list a directory again where a link leads to it higher up than it was found', () => {
      // without the link, `sub` is at the limit
      const file = 'again/a/b/c/sub/x.txt'
      fs.mkdirSync(`${base}/again/a/b/c/sub`, { recursive: true })
      fs.writeFileSync(`${base}/${file}`, '')
      expect(walk('again', { followSymlinks: true, maxDepth: 4 })).not.toContain(file)
      linkTo('again/a/b/c', 'again/z')
      expect(walk('again', { followSymlinks: true, maxDepth: 4 })).toContain(file)
    })

    it('should be followed no deeper than the depth allows', () => {
      expect(walk('links', { followSymlinks: true, maxDepth: 1 })).toEqual([
        'links/dead',
        'links/dir',
        'links/loop-a',
        'links/loop-b',
      ])
    })
  })
})
