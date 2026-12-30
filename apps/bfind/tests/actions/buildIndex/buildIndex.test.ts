import { CONFIG_FILEPATH } from '../../../src/constants'
import { FILE_LIST_FILENAME } from '../../../src/constants'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { buildIndex } from '../../../src/actions/buildIndex/buildIndex'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failFsCall } from '../../helpers/failFsCall'
import { failRealpath } from '../../helpers/failRealpath'
import { findIndexes } from '../../../src/indexStore/findIndexes'
import fs from 'fs-extra'
import { isIndexBeingBuilt } from '../../../src/indexStore/isIndexBeingBuilt'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import upath from 'upath'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(buildIndex.name, () => {
  const root = makeTempDir('buildIndex', {
    'a.ts': '',
    'src/b.ts': '',
    'src/c.md': '',
    'Makefile': '',
    'node_modules/pkg/index.js': '',
    'bin/tool.sh': '',
  })
  const SETTINGS = {
    rootdirs: [root],
    rootdirsIncludePATH: false,
    ignoreDirpathsGlob: [],
    ignoreDirnamesGlob: ['bin'],
  }
  const INDEXED = ['Makefile', 'a.ts', 'node_modules/pkg/index.js', 'src/b.ts', 'src/c.md']

  /** What a build printed to stdout and to stderr. */
  const printed = { out: [] as unknown[], err: [] as unknown[] }
  beforeEach(() => {
    fs.emptyDirSync(appData)
    fs.outputJsonSync(CONFIG_FILEPATH, SETTINGS)
    printed.out = []
    printed.err = []
    vi.spyOn(console, 'log').mockImplementation((line) => {
      return void printed.out.push(line)
    })
    vi.spyOn(console, 'error').mockImplementation((line) => {
      return void printed.err.push(line)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })
  afterAll(() => {
    return fs.removeSync(root)
  })

  /** The files of the index that is searched, as names below the root. */
  const indexed = () => {
    const fspaths = fs.readJsonSync(upath.join(findIndexes()[0], FILE_LIST_FILENAME)) as string[]
    return fspaths
      .map((fspath) => {
        return fspath.slice(root.length + 1)
      })
      .sort()
  }

  it('should index the files of the directories of the config, without what it ignores', async () => {
    await buildIndex()
    expect(indexed()).toEqual(INDEXED)
  })

  it('should print what it did, without the counts', async () => {
    await buildIndex()
    expect(printed.out).toEqual([{ filesIndexed: 5, indexSizeMB: 0, completedInSeconds: expect.any(Number) }])
  })

  it('should print what it did as JSON, and nothing else to stdout, when asked to', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, printScanIgnored: true })
    await buildIndex({ json: true })
    expect(printed.out).toHaveLength(1)
    expect(JSON.parse(String(printed.out[0]))).toEqual({
      filesIndexed: 5,
      indexSizeMB: 0,
      completedInSeconds: expect.any(Number),
    })
    expect(printed.err).toEqual([`Ignored by directory name: ${root}/bin`])
  })

  it('should count the files of each extension, the most first, when asked to', async () => {
    await buildIndex({ counts: true })
    const [summary] = printed.out as { fileExtensions: Record<string, number> }[]
    expect(summary.fileExtensions).toEqual({ '.ts': 2, '.md': 1, '': 1, '.js': 1 })
    expect(Object.keys(summary.fileExtensions)[0]).toBe('.ts')
    expect(summary).not.toHaveProperty('fileTypes')
  })

  it('should index a directory once that the config has twice, also as a glob', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, {
      ...SETTINGS,
      rootdirs: [root, `${upath.dirname(root)}/${upath.basename(root)}*`],
    })
    await buildIndex()
    expect(indexed()).toEqual(INDEXED)
  })

  it('should index the files of the PATH too when the config says so', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, {
      ...SETTINGS,
      rootdirs: [`${root}/src`],
      ignoreDirnamesGlob: [],
      rootdirsIncludePATH: true,
    })
    vi.stubEnv('PATH', `${root}/bin`)
    await buildIndex()
    expect(indexed()).toEqual(['bin/tool.sh', 'src/b.ts', 'src/c.md'])
  })

  it.each(['EACCES', 'EPERM'])(
    'should index the other rootdirs when one cannot be read (%s), and say which and why only when the config says so',
    async (code) => {
      const settings = { ...SETTINGS, rootdirs: [`${root}/src`, `${root}/node_modules`] }
      fs.outputJsonSync(CONFIG_FILEPATH, settings)
      failRealpath(`${root}/node_modules`, code)
      await buildIndex()
      expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
      expect(printed.out).toHaveLength(1)

      printed.out = []
      fs.outputJsonSync(CONFIG_FILEPATH, { ...settings, printScanErrors: true })
      await buildIndex()
      expect(printed.out).toEqual([
        `Left out of rootdirs: ${code}: cannot resolve ${root}/node_modules`,
        expect.objectContaining({ filesIndexed: 2 }),
      ])
    }
  )

  it('should tell of a rootdirs entry on a share that cannot be reached', async () => {
    const rootdirs = [`${root}/src`, `${root}/unreachable`]
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs, printScanErrors: true })
    failRealpath(`${root}/unreachable`, 'UNKNOWN')
    await buildIndex()
    expect(printed.out).toEqual([
      `Left out of rootdirs: UNKNOWN: cannot resolve ${root}/unreachable`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should say nothing of a rootdirs entry that is a glob, a file or not there', async () => {
    const rootdirs = [`${root}/sr*`, `${root}/{bin,src}`, `${root}/a.ts`, `${root}/nosuch`]
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs, printScanErrors: true })
    await buildIndex()
    expect(printed.out).toEqual([expect.objectContaining({ filesIndexed: 2 })])
  })

  it.each(['EACCES', 'EPERM', 'EBUSY', 'UNKNOWN'])(
    'should index the other matches of a glob when one cannot be read (%s), and say which and why only when the config says so',
    async (code) => {
      const settings = { ...SETTINGS, rootdirs: [`${root}/*`] }
      fs.outputJsonSync(CONFIG_FILEPATH, settings)
      failRealpath(`${root}/node_modules`, code)
      await buildIndex()
      expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
      expect(printed.out).toHaveLength(1)

      printed.out = []
      fs.outputJsonSync(CONFIG_FILEPATH, { ...settings, printScanErrors: true })
      await buildIndex()
      expect(printed.out).toEqual([
        `Left out of rootdirs: ${code}: cannot resolve ${root}/node_modules`,
        expect.objectContaining({ filesIndexed: 2 }),
      ])
    }
  )

  it('should name a directory that a glob cannot list, only when the config says so', async () => {
    const settings = { ...SETTINGS, rootdirs: [`${root}/src`, `${root}/node_modules/*`] }
    fs.outputJsonSync(CONFIG_FILEPATH, settings)
    failFsCall('readdirSync', `${root}/node_modules`, 'EPERM')
    await buildIndex()
    expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
    expect(printed.out).toHaveLength(1)

    printed.out = []
    fs.outputJsonSync(CONFIG_FILEPATH, { ...settings, printScanErrors: true })
    await buildIndex()
    expect(printed.out).toEqual([
      `Left out of rootdirs: EPERM: cannot read ${root}/node_modules`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should fail when a directory that a glob lists fails in a way that is not expected', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs: [`${root}/node_modules/*`] })
    failFsCall('readdirSync', `${root}/node_modules`, 'EIO')
    await expect(buildIndex()).rejects.toThrow('EIO')
  })

  it('should leave out without a word a match whose path is too long to follow', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs: [`${root}/*`], printScanErrors: true })
    failRealpath(`${root}/node_modules`, 'ENAMETOOLONG')
    await buildIndex()
    expect(printed.out).toEqual([expect.objectContaining({ filesIndexed: 2 })])
  })

  it('should tell once of a directory that rootdirs names and a glob matches', async () => {
    const rootdirs = [`${root}/node_modules`, `${root}/*`, `${root}/node_modules/`]
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs, printScanErrors: true })
    failRealpath(`${root}/node_modules`, 'EPERM')
    await buildIndex()
    expect(printed.out).toEqual([
      `Left out of rootdirs: EPERM: cannot resolve ${root}/node_modules`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should fail when a rootdirs entry fails in a way that is not expected', async () => {
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, rootdirs: [`${root}/nosuch`], printScanErrors: true })
    failRealpath(`${root}/nosuch`, 'EIO')
    await expect(buildIndex()).rejects.toThrow('EIO')
  })

  it('should not build while the index is being built already', async () => {
    const { acquireIndexLock } = await import('../../../src/indexStore/acquireIndexLock')
    const release = acquireIndexLock()
    await expect(buildIndex()).rejects.toThrow('The index is being built already')
    release?.()
    expect(findIndexes()).toEqual([])
  })

  it('should give the lock back, when it is done and when it fails', async () => {
    await buildIndex()
    expect(isIndexBeingBuilt()).toBe(false)
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, ignoreDirpathsRegex: ['('] })
    await expect(buildIndex()).rejects.toThrow('Invalid regular expression')
    expect(isIndexBeingBuilt()).toBe(false)
  })
})
