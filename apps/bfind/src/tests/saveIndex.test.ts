import { FILE_LIST_FILENAME } from '../constants'
import { INDEX_CONFIG_FILENAME } from '../constants'
import { INDEX_DATA_DIRPATH } from '../constants'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findIndexes } from '../indexStore/findIndexes'
import fs from 'fs-extra'
import { indexedConfig } from '../config'
import { it } from 'vitest'
import { saveIndex } from '../actions/buildIndex/saveIndex'
import { testConfig } from './helpers/testConfig'
import upath from 'upath'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => (await import('./helpers/useTempAppData')).useTempAppData())

beforeEach(() => fs.emptyDirSync(appData))
afterAll(() => fs.removeSync(appData))

describe(saveIndex.name, () => {
  it('should write the paths and the config of what is indexed to a directory named by when the build started', async () => {
    const config = testConfig({ rootdirs: ['/a'], maxResults: 7 })
    const dirpath = await saveIndex(config, 1234, ['/a/b.ts', '/a/c d.ts'])
    expect(dirpath).toBe(upath.join(INDEX_DATA_DIRPATH, '1234'))
    expect(fs.readdirSync(dirpath).sort()).toEqual([INDEX_CONFIG_FILENAME, FILE_LIST_FILENAME].sort())
    expect(fs.readJsonSync(upath.join(dirpath, FILE_LIST_FILENAME))).toEqual(['/a/b.ts', '/a/c d.ts'])
    expect(fs.readJsonSync(upath.join(dirpath, INDEX_CONFIG_FILENAME))).toEqual(indexedConfig(config))
  })

  it('should make the index the one that is searched', async () => {
    await saveIndex(testConfig(), 1, [])
    const newer = await saveIndex(testConfig(), 2, [])
    expect(findIndexes()[0]).toBe(newer)
  })

  it('should write over what a build that started at the same time left', async () => {
    fs.outputFileSync(upath.join(INDEX_DATA_DIRPATH, '5', 'left.txt'), '')
    const dirpath = await saveIndex(testConfig(), 5, [])
    expect(fs.existsSync(upath.join(dirpath, 'left.txt'))).toBe(false)
  })

  it('should delete the indexes that are no longer needed', async () => {
    for (const startedAt of [1, 2, 3]) {
      await saveIndex(testConfig(), startedAt, [])
    }
    expect(fs.readdirSync(INDEX_DATA_DIRPATH).sort()).toEqual(['2', '3'])
  })
})
