import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { resolveDirpathGlobs } from '../resolveDirpathGlobs'
import upath from 'upath'

const base = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'resolveDirpathGlobs-'))))
for (const dirpath of ['apps/a', 'apps/b/inner', 'libs/c', 'data[1]']) {
  fs.ensureDirSync(upath.join(base, dirpath))
}
fs.outputFileSync(upath.join(base, 'apps/file.txt'), '')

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
