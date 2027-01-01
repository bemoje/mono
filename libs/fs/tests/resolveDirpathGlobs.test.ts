import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import nodeFs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import { resolveDirpathGlobs } from '../src/resolveDirpathGlobs'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '../src/removeWhenFree'

const base = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'resolveDirpathGlobs-'))))
for (const dirpath of ['apps/a', 'apps/b/inner', 'libs/c', 'data[1]']) {
  fs.ensureDirSync(upath.join(base, dirpath))
}
fs.outputFileSync(upath.join(base, 'apps/file.txt'), '')

fs.ensureDirSync(upath.join(base, 'links/dir'))
linkTo('gone', 'links/dead')
linkTo('apps/file.txt', 'links/to-file')
linkTo('links/loop-b', 'links/loop-a')
linkTo('links/loop-a', 'links/loop-b')

/** A junction needs no rights on Windows. Elsewhere the type is ignored: a symlink is made. */
function linkTo(target: string, linkpath: string) {
  fs.symlinkSync(upath.join(base, target), upath.join(base, linkpath), 'junction')
}

/** Makes every call of the method fail for the path, as for what there is no right to. */
function failFsCall(method: 'lstatSync' | 'readdirSync', failingPath: string, code: string) {
  const call = nodeFs[method] as (...args: unknown[]) => unknown
  vi.spyOn(nodeFs, method).mockImplementation(((fspath: string, ...rest: unknown[]) => {
    if (upath.resolve(fspath) === failingPath) {
      throw Object.assign(new Error(code), { code })
    }
    return call(fspath, ...rest)
  }) as never)
}

function failRealpathOnce(code: string) {
  vi.spyOn(fs.realpathSync, 'native').mockImplementationOnce(() => {
    throw Object.assign(new Error(code), { code })
  })
}

describe(resolveDirpathGlobs.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should give the directories that the globs match, sorted, and no file', () => {
    expect(resolveDirpathGlobs([`${base}/libs/*`, `${base}/apps/*`])).toEqual([
      `${base}/apps/a`,
      `${base}/apps/b`,
      `${base}/libs/c`,
    ])
  })

  it('should give no directory inside another, and each once', () => {
    expect(
      resolveDirpathGlobs([`${base}/apps/b/inner`, `${base}/apps`, `${base}/apps/`, `${base}/{apps,libs}`])
    ).toEqual([`${base}/apps`, `${base}/libs`])
  })

  it('should give no directory inside the root of the file system, when it is given', () => {
    const root = upath.parse(base).root
    expect(resolveDirpathGlobs([`${base}/apps`, root])).toEqual([root])
  })

  it('should take a path as a glob, which writes glob syntax in a name as a class', () => {
    expect(resolveDirpathGlobs([`${base}/data[1]`])).toEqual([])
    expect(resolveDirpathGlobs([`${base}/data[[]1]`])).toEqual([`${base}/data[1]`])
  })

  it('should give nothing for a glob that matches nothing', () => {
    expect(resolveDirpathGlobs([`${base}/none`, `${base}/apps/file.txt`])).toEqual([])
  })

  it('should leave out a link that leads to nothing, to a file or into a loop', () => {
    expect(resolveDirpathGlobs([`${base}/links/*`])).toEqual([`${base}/links/dir`])
    expect(resolveDirpathGlobs([`${base}/links/dead`])).toEqual([])
  })

  it('should leave out a directory that cannot be read', () => {
    for (const code of ['EPERM', 'EACCES', 'EBUSY', 'UNKNOWN', 'ENOTCONN', 'ESTALE', 'EHOSTDOWN']) {
      failRealpathOnce(code)
      expect(resolveDirpathGlobs([`${base}/apps`])).toEqual([])
    }
  })

  describe('onUnresolvable', () => {
    /** What `resolveDirpathGlobs` told of, as the path and the code of the error. */
    function toldOf(globs: string[]): [string, unknown][] {
      const told: [string, unknown][] = []
      resolveDirpathGlobs(globs, (dirpath, error) => {
        told.push([dirpath, (error as NodeJS.ErrnoException).code])
      })
      return told
    }

    it('should be told of a match that cannot be read, and of no other', () => {
      failRealpathOnce('EPERM')
      const told = toldOf([`${base}/libs/*`])
      expect(told).toEqual([[`${base}/libs/c`, 'EPERM']])
    })

    it('should be told of a link that leads to nothing or into a loop', () => {
      expect(toldOf([`${base}/links/{dead,loop-a,loop-b}`]).sort()).toEqual([
        [`${base}/links/dead`, 'ENOENT'],
        [`${base}/links/loop-a`, 'ELOOP'],
        [`${base}/links/loop-b`, 'ELOOP'],
      ])
    })

    it('should be told nothing of a match that is no directory', () => {
      vi.spyOn(fs.realpathSync, 'native').mockReturnValueOnce(`${base}/apps/file.txt`)
      expect(toldOf([`${base}/apps`])).toEqual([])
    })

    it('should be told once of a named directory that is not matched, however it is written', () => {
      expect(toldOf([`${base}/none`, `${base}/none/`, `${base}/apps/../none`])).toEqual([
        [`${base}/none`, 'ENOENT'],
      ])
    })

    it('should be told once of a directory that is both named and matched', () => {
      vi.spyOn(fs.realpathSync, 'native').mockImplementation(() => {
        throw Object.assign(new Error('EPERM'), { code: 'EPERM' })
      })
      expect(toldOf([`${base}/libs/c`, `${base}/libs/*`, `${base}/libs/c/`])).toEqual([
        [`${base}/libs/c`, 'EPERM'],
      ])
      vi.restoreAllMocks()
    })

    it.each([
      ['win32', 1],
      ['linux', 2],
    ])('should take names that differ in case for one directory on Windows alone (%s)', (platform, times) => {
      const actual = process.platform
      Object.defineProperty(process, 'platform', { value: platform })
      try {
        expect(toldOf([`${base}/none`, `${base}/NONE`])).toHaveLength(times)
      } finally {
        Object.defineProperty(process, 'platform', { value: actual })
      }
    })

    it('should be told of a named directory that the glob cannot match, whatever the error', () => {
      failRealpathOnce('EIO')
      expect(toldOf([`${base}/none`])).toEqual([[`${base}/none`, 'EIO']])
    })

    it('should be told nothing of a glob with wildcards that matches nothing, or of a name written as a class', () => {
      expect(toldOf([`${base}/none*`, `${base}/{none,nor}`, `${base}/data[[]1]`])).toEqual([])
    })

    describe('a directory that cannot be listed for a glob', () => {
      afterEach(() => {
        vi.restoreAllMocks()
      })

      it.each(['EPERM', 'EACCES', 'EBUSY', 'UNKNOWN'])('should be told of once (%s)', (code) => {
        failFsCall('readdirSync', `${base}/libs`, code)
        expect(toldOf([`${base}/libs/*`, `${base}/libs/c*`])).toEqual([[`${base}/libs`, code]])
      })

      it('should not keep the matches of the other directories from being given', () => {
        failFsCall('readdirSync', `${base}/libs`, 'EPERM')
        expect(resolveDirpathGlobs([`${base}/libs/*`, `${base}/apps/*`])).toEqual([
          `${base}/apps/a`,
          `${base}/apps/b`,
        ])
      })

      it('should be told of once when it cannot be resolved either', () => {
        failFsCall('readdirSync', `${base}/libs/c`, 'EPERM')
        vi.spyOn(fs.realpathSync, 'native').mockImplementation(() => {
          throw Object.assign(new Error('EACCES'), { code: 'EACCES' })
        })
        expect(toldOf([`${base}/libs/c`, `${base}/libs/c/*`])).toEqual([[`${base}/libs/c`, 'EPERM']])
      })

      it('should be told of a match after a wildcard that cannot be looked at', () => {
        failFsCall('lstatSync', `${base}/libs/c`, 'EPERM')
        expect(toldOf([`${base}/*/c`])).toEqual([[`${base}/libs/c`, 'EPERM']])
      })

      it('should let through what onUnresolvable throws', () => {
        failFsCall('readdirSync', `${base}/libs`, 'EPERM')
        expect(() => {
          return resolveDirpathGlobs([`${base}/libs/*`], (_dirpath, error) => {
            throw error
          })
        }).toThrow('EPERM')
      })
    })

    it('should be told nothing of a glob under a directory that is not there, or under a file', () => {
      expect(toldOf([`${base}/none/*`, `${base}/apps/file.txt/*`])).toEqual([])
    })
  })

  it('should leave out a directory that became a file after it was matched', () => {
    vi.spyOn(fs.realpathSync, 'native').mockReturnValueOnce(`${base}/apps/file.txt`)
    expect(resolveDirpathGlobs([`${base}/apps`])).toEqual([])
  })

  it('should throw any other failure to list a directory for a glob', () => {
    failFsCall('readdirSync', `${base}/libs`, 'EIO')
    expect(() => {
      return resolveDirpathGlobs([`${base}/libs/*`])
    }).toThrow('EIO')
    vi.restoreAllMocks()
  })

  it('should throw any other failure to resolve a match', () => {
    failRealpathOnce('EIO')
    expect(() => {
      return resolveDirpathGlobs([`${base}/apps`])
    }).toThrow('EIO')
  })

  it.runIf(process.platform === 'win32')(
    'should give a directory as written on disk, in any case it is given',
    () => {
      const lower = `${base[0].toLowerCase()}${base.slice(1)}`
      expect(resolveDirpathGlobs([`${lower}/APPS`, `${base.replaceAll('/', '\\')}\\apps\\`])).toEqual([
        `${base}/apps`,
      ])
    }
  )
})
