import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { resolveDirpathGlobs } from '../resolveDirpathGlobs'
import upath from 'upath'
import { vi } from 'vitest'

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

function failRealpathOnce(code: string) {
  vi.spyOn(fs.realpathSync, 'native').mockImplementationOnce(() => {
    throw Object.assign(new Error(code), { code })
  })
}

describe(resolveDirpathGlobs.name, () => {
  afterAll(() => {
    return fs.removeSync(base)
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

  it('should leave out a folder that there is no right to resolve', () => {
    for (const code of ['EPERM', 'EACCES']) {
      failRealpathOnce(code)
      expect(resolveDirpathGlobs([`${base}/apps`])).toEqual([])
    }
  })

  it('should leave out a folder that became a file after it was matched', () => {
    vi.spyOn(fs.realpathSync, 'native').mockReturnValueOnce(`${base}/apps/file.txt`)
    expect(resolveDirpathGlobs([`${base}/apps`])).toEqual([])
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
