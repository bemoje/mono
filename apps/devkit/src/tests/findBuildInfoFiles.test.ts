import { describe } from 'vitest'
import { expect } from 'vitest'
import { findBuildInfoFiles } from '../lib/findBuildInfoFiles'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'

describe(findBuildInfoFiles.name, { timeout: 30_000 }, () => {
  let root: string
  beforeEach(() => {
    root = upath.normalize(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'build-info-'))))
  })
  afterEach(() => {
    fs.removeSync(root)
  })
  const write = (file: string, config: object) => {
    return fs.outputJsonSync(upath.join(root, file), config)
  }

  it('should give nothing for no project', async () => {
    expect(await findBuildInfoFiles(root, [])).toEqual([])
  })

  it('should give the file that the project names, as a path from the folder of its tsconfig', async () => {
    write('tsconfig.json', { compilerOptions: { incremental: true, tsBuildInfoFile: '.cache/tsc/a.tsbuildinfo' } })
    expect(await findBuildInfoFiles(root, ['tsconfig.json'])).toEqual([`${root}/.cache/tsc/a.tsbuildinfo`])
  })

  it('should give nothing for a project that names none, also with incremental on', async () => {
    write('tsconfig.json', { compilerOptions: { incremental: true } })
    write('tsconfig.other.json', {})
    expect(await findBuildInfoFiles(root, ['tsconfig.json', 'tsconfig.other.json'])).toEqual([])
  })

  it('should give the file of the config that a project extends, as that config names it', async () => {
    write('base/tsconfig.base.json', { compilerOptions: { tsBuildInfoFile: '.cache/base.tsbuildinfo' } })
    write('libs/a/tsconfig.json', { extends: '../../base/tsconfig.base.json' })
    expect(await findBuildInfoFiles(root, ['libs/a/tsconfig.json'])).toEqual([
      `${root}/base/.cache/base.tsbuildinfo`,
    ])
  })

  it('should give the file of the project, not of the config it extends, where it names its own', async () => {
    write('tsconfig.json', { compilerOptions: { tsBuildInfoFile: '.cache/root.tsbuildinfo' } })
    write('libs/a/tsconfig.json', {
      extends: '../../tsconfig.json',
      compilerOptions: { tsBuildInfoFile: '.cache/a.tsbuildinfo' },
    })
    expect(await findBuildInfoFiles(root, ['libs/a/tsconfig.json'])).toEqual([
      `${root}/libs/a/.cache/a.tsbuildinfo`,
    ])
  })

  it('should give one for each project that names one, in the order of the projects', async () => {
    write('tsconfig.json', { compilerOptions: { tsBuildInfoFile: 'one.tsbuildinfo' } })
    write('none.json', {})
    write('tsconfig.two.json', { compilerOptions: { tsBuildInfoFile: 'two.tsbuildinfo' } })
    expect(await findBuildInfoFiles(root, ['tsconfig.two.json', 'none.json', 'tsconfig.json'])).toEqual([
      `${root}/two.tsbuildinfo`,
      `${root}/one.tsbuildinfo`,
    ])
  })

  it('should not look for the files that the project takes in', async () => {
    write('tsconfig.json', { include: ['src/**/*'], compilerOptions: { tsBuildInfoFile: 'a.tsbuildinfo' } })
    expect(await findBuildInfoFiles(root, ['tsconfig.json'])).toEqual([`${root}/a.tsbuildinfo`])
  })

  it('should give nothing for a project that is not there', async () => {
    expect(await findBuildInfoFiles(root, ['nowhere/tsconfig.json'])).toEqual([])
  })
})
