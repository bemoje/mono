import { CONFIG_FILEPATH } from '../constants'
import { FILE_LIST_FILENAME } from '../constants'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { buildIndex } from '../actions/buildIndex/buildIndex'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findIndexes } from '../indexStore/findIndexes'
import fs from 'fs-extra'
import { isIndexBeingBuilt } from '../indexStore/isIndexBeingBuilt'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import upath from 'upath'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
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

  it('should count the files of each extension and of each type, the most first, when asked to', async () => {
    await buildIndex({ counts: true })
    const [summary] = printed.out as {
      fileExtensions: Record<string, number>
      fileTypes: Record<string, number>
    }[]
    expect(summary.fileExtensions).toEqual({ '.ts': 2, '.md': 1, '': 1, '.js': 1 })
    expect(Object.keys(summary.fileExtensions)[0]).toBe('.ts')
    expect(Object.entries(summary.fileTypes).slice(0, 3)).toEqual([
      ['ts', 2],
      ['typescript', 2],
      ['typoscript', 2],
    ])
    expect(summary.fileTypes).toMatchObject({ make: 1, markdown: 1, js: 1, rust: 0 })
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

  it('should not build while the index is being built already', async () => {
    const { acquireIndexLock } = await import('../indexStore/acquireIndexLock')
    const release = acquireIndexLock()
    await expect(buildIndex()).rejects.toThrow('The index is being built already')
    release?.()
    expect(findIndexes()).toEqual([])
  })

  it('should give the lock back, when it is done and when it fails', async () => {
    await buildIndex()
    expect(isIndexBeingBuilt()).toBe(false)
    fs.outputJsonSync(CONFIG_FILEPATH, { ...SETTINGS, ignoreTypes: ['nosuch'] })
    await expect(buildIndex()).rejects.toThrow('Unknown file types')
    expect(isIndexBeingBuilt()).toBe(false)
  })
})
