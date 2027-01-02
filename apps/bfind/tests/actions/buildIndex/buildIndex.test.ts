import { FILE_LIST_FILENAME } from '../../../src/constants'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { buildIndex } from '../../../src/actions/buildIndex/buildIndex'
import type { IndexBuild } from '../../../src/actions/buildIndex/IndexBuild'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { failFsCall } from '../../helpers/failFsCall'
import { failRealpath } from '../../helpers/failRealpath'
import { findIndexes } from '../../../src/indexStore/findIndexes'
import fs from 'fs-extra'
import nodeFs from 'node:fs'
import { isIndexBeingBuilt } from '../../../src/indexStore/isIndexBeingBuilt'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { testRecipe } from '../../helpers/testRecipe'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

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
    include: [root],
    includePATH: false,
    ignore: ['bin/'],
  }
  const INDEXED = ['Makefile', 'a.ts', 'node_modules/pkg/index.js', 'src/b.ts', 'src/c.md']

  /** What a build printed to stdout and to stderr. */
  const printed = { out: [] as unknown[], err: [] as unknown[] }
  beforeEach(async () => {
    await emptyWhenFree(appData)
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
    return removeWhenFree(root)
  })

  /** Builds with the settings of the tests, and those of the test in their place. */
  const build = (settings: Partial<IndexBuild['settings']> = {}, opts: Parameters<typeof buildIndex>[1] = {}) => {
    return buildIndex(testRecipe({ ...SETTINGS, ...settings }), opts)
  }

  /** The files of the index that is searched, as names below the root. */
  const indexed = () => {
    const fspaths = fs.readJsonSync(upath.join(findIndexes()[0], FILE_LIST_FILENAME)) as string[]
    return fspaths
      .map((fspath) => {
        return fspath.slice(root.length + 1)
      })
      .sort()
  }

  it('should index the files of what is included, without what is ignored', async () => {
    await build()
    expect(indexed()).toEqual(INDEXED)
  })

  it('should save the files in the order of the index, not in that of the walks', async () => {
    await build({ include: [`${root}/node_modules/pkg`, `${root}/src`] })
    const saved = fs.readJsonSync(upath.join(findIndexes()[0], FILE_LIST_FILENAME))
    expect(saved).toEqual([`${root}/src/b.ts`, `${root}/src/c.md`, `${root}/node_modules/pkg/index.js`])
  })

  it('should print what it did, without the counts', async () => {
    await build()
    expect(printed.out).toEqual([{ filesIndexed: 5, indexSizeMB: 0, completedInSeconds: expect.any(Number) }])
  })

  it('should print what it did as JSON, and nothing else to stdout, when asked to', async () => {
    await build({}, { json: true, printScanIgnored: true })
    expect(printed.out).toHaveLength(1)
    expect(JSON.parse(String(printed.out[0]))).toEqual({
      filesIndexed: 5,
      indexSizeMB: 0,
      completedInSeconds: expect.any(Number),
    })
    expect(printed.err).toEqual([`Ignored by --ignore bin/: ${root}/bin`])
  })

  it('should count the files of each extension, the most first, when asked to', async () => {
    await build({}, { counts: true })
    const [summary] = printed.out as { fileExtensions: Record<string, number> }[]
    expect(summary.fileExtensions).toEqual({ '.ts': 2, '.md': 1, '': 1, '.js': 1 })
    expect(Object.keys(summary.fileExtensions)[0]).toBe('.ts')
    expect(summary).not.toHaveProperty('fileTypes')
  })

  it('should index an include below a directory that is ignored or cannot be read, and each file once', async () => {
    const include = [root, `${root}/src`, `${root}/node_modules/pkg`]
    await build({ include })
    expect(indexed()).toEqual(INDEXED)

    await build({ include, ignore: ['bin/', 'src/'] })
    expect(indexed()).toEqual(['Makefile', 'a.ts', 'node_modules/pkg/index.js'])

    await build({ include, ignore: ['bin/', root] })
    expect(indexed()).toEqual(['node_modules/pkg/index.js', 'src/b.ts', 'src/c.md'])

    const { readdir } = nodeFs
    vi.spyOn(nodeFs, 'readdir').mockImplementation(((dirpath: string, done: (error: Error) => void) => {
      if (upath.toUnix(dirpath) === `${root}/node_modules`) {
        done(new Error('EPERM'))
      } else {
        readdir(dirpath, done as never)
      }
    }) as never)
    await build({ include }, { printScanErrors: true })
    expect(printed.out).toContainEqual(expect.stringContaining('Failed to read path'))
    expect(indexed()).toEqual(INDEXED)
  })

  it('should index a directory once that is a root twice, also as a glob', async () => {
    await build({ include: [root, `${upath.dirname(root)}/${upath.basename(root)}*`] })
    expect(indexed()).toEqual(INDEXED)
  })

  it('should index the files of the PATH too when asked to', async () => {
    vi.stubEnv('PATH', `${root}/bin`)
    await build({
      include: [`${root}/src`],
      ignore: [],
      includePATH: true,
    })
    expect(indexed()).toEqual(['bin/tool.sh', 'src/b.ts', 'src/c.md'])
  })

  it.each(['EACCES', 'EPERM'])(
    'should index the other includes when one cannot be read (%s), and say which and why only when asked to',
    async (code) => {
      const settings = { include: [`${root}/src`, `${root}/node_modules`] }
      failRealpath(`${root}/node_modules`, code)
      await build(settings)
      expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
      expect(printed.out).toHaveLength(1)

      printed.out = []
      await build(settings, { printScanErrors: true })
      expect(printed.out).toEqual([
        `Left out of the includes: ${code}: cannot resolve ${root}/node_modules`,
        expect.objectContaining({ filesIndexed: 2 }),
      ])
    }
  )

  it('should tell of an include on a share that cannot be reached', async () => {
    const include = [`${root}/src`, `${root}/unreachable`]
    failRealpath(`${root}/unreachable`, 'UNKNOWN')
    await build({ include }, { printScanErrors: true })
    expect(printed.out).toEqual([
      `Left out of the includes: UNKNOWN: cannot resolve ${root}/unreachable`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should say nothing of an include that is a glob, a file or not there', async () => {
    const include = [`${root}/sr*`, `${root}/{bin,src}`, `${root}/a.ts`, `${root}/nosuch`]
    await build({ include }, { printScanErrors: true })
    expect(printed.out).toEqual([expect.objectContaining({ filesIndexed: 2 })])
  })

  it.each(['EACCES', 'EPERM', 'EBUSY', 'UNKNOWN'])(
    'should index the other matches of a glob when one cannot be read (%s), and say which and why only when asked to',
    async (code) => {
      const settings = { include: [`${root}/*`] }
      failRealpath(`${root}/node_modules`, code)
      await build(settings)
      expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
      expect(printed.out).toHaveLength(1)

      printed.out = []
      await build(settings, { printScanErrors: true })
      expect(printed.out).toEqual([
        `Left out of the includes: ${code}: cannot resolve ${root}/node_modules`,
        expect.objectContaining({ filesIndexed: 2 }),
      ])
    }
  )

  it('should name a directory that a glob cannot list, only when asked to', async () => {
    const settings = { include: [`${root}/src`, `${root}/node_modules/*`] }
    failFsCall('readdirSync', `${root}/node_modules`, 'EPERM')
    await build(settings)
    expect(indexed()).toEqual(['src/b.ts', 'src/c.md'])
    expect(printed.out).toHaveLength(1)

    printed.out = []
    await build(settings, { printScanErrors: true })
    expect(printed.out).toEqual([
      `Left out of the includes: EPERM: cannot read ${root}/node_modules`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should fail when a directory that a glob lists fails in a way that is not expected', async () => {
    failFsCall('readdirSync', `${root}/node_modules`, 'EIO')
    await expect(build({ include: [`${root}/node_modules/*`] })).rejects.toThrow('EIO')
  })

  it('should leave out without a word a match whose path is too long to follow', async () => {
    failRealpath(`${root}/node_modules`, 'ENAMETOOLONG')
    await build({ include: [`${root}/*`] }, { printScanErrors: true })
    expect(printed.out).toEqual([expect.objectContaining({ filesIndexed: 2 })])
  })

  it('should tell once of a directory that an include names and a glob matches', async () => {
    const include = [`${root}/node_modules`, `${root}/*`, `${root}/node_modules/`]
    failRealpath(`${root}/node_modules`, 'EPERM')
    await build({ include }, { printScanErrors: true })
    expect(printed.out).toEqual([
      `Left out of the includes: EPERM: cannot resolve ${root}/node_modules`,
      expect.objectContaining({ filesIndexed: 2 }),
    ])
  })

  it('should fail when an include fails in a way that is not expected', async () => {
    failRealpath(`${root}/nosuch`, 'EIO')
    await expect(build({ include: [`${root}/nosuch`] }, { printScanErrors: true })).rejects.toThrow('EIO')
  })

  it('should not build while the index is being built already', async () => {
    const { acquireIndexLock } = await import('../../../src/indexStore/acquireIndexLock')
    const release = acquireIndexLock()
    await expect(build()).rejects.toThrow('The index is being built already')
    release?.()
    expect(findIndexes()).toEqual([])
  })

  it('should give the lock back, when it is done and when it fails', async () => {
    await build()
    expect(isIndexBeingBuilt()).toBe(false)
    await expect(build({ ignoreRegex: ['('] })).rejects.toThrow('Invalid regular expression')
    expect(isIndexBeingBuilt()).toBe(false)
  })
})
