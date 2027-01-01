import { FILE_LIST_FILENAME } from '../../../src/constants'
import { INDEX_CONFIG_FILENAME } from '../../../src/constants'
import { INDEX_DATA_DIRPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findIndexes } from '../../../src/indexStore/findIndexes'
import fs from 'fs-extra'
import nodeFs from 'node:fs'
import { it } from 'vitest'
import { saveIndex } from '../../../src/actions/buildIndex/saveIndex'
import { testRecipe } from '../../helpers/testRecipe'
import upath from 'upath'
import { vi } from 'vitest'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

beforeEach(() => {
  return emptyWhenFree(appData)
})
afterEach(() => {
  return vi.restoreAllMocks()
})

// fails for the one file, as a full disk does
function failFsPromise(method: 'writeFile' | 'rename', failingName: string): void {
  const call = nodeFs.promises[method] as (...args: unknown[]) => Promise<void>
  vi.spyOn(nodeFs.promises, method).mockImplementation((async (fspath: unknown, ...rest: unknown[]) => {
    if (upath.basename(String(fspath)) === failingName) {
      throw new Error('ENOSPC: no space left on device')
    }
    return call(fspath, ...rest)
  }) as never)
}

describe(saveIndex.name, () => {
  it('should write the paths and the recipe to a directory named by when the build started', async () => {
    const recipe = testRecipe({ rootdirs: ['/a'] }, ['--rootdirs', '/a'])
    const dirpath = await saveIndex(recipe, 1234, ['/a/b.ts', '/a/c d.ts'])
    expect(dirpath).toBe(upath.join(INDEX_DATA_DIRPATH, '1234'))
    expect(fs.readdirSync(dirpath).sort()).toEqual([INDEX_CONFIG_FILENAME, FILE_LIST_FILENAME].sort())
    expect(fs.readJsonSync(upath.join(dirpath, FILE_LIST_FILENAME))).toEqual(['/a/b.ts', '/a/c d.ts'])
    expect(fs.readJsonSync(upath.join(dirpath, INDEX_CONFIG_FILENAME))).toEqual(recipe)
  })

  it('should make the index the one that is searched', async () => {
    await saveIndex(testRecipe(), 1, [])
    const newer = await saveIndex(testRecipe(), 2, [])
    expect(findIndexes()[0]).toBe(newer)
  })

  it('should write over what a build that started at the same time left', async () => {
    fs.outputFileSync(upath.join(INDEX_DATA_DIRPATH, '5', 'left.txt'), '')
    const dirpath = await saveIndex(testRecipe(), 5, [])
    expect(fs.existsSync(upath.join(dirpath, 'left.txt'))).toBe(false)
  })

  it.each([
    ['the file list', 'writeFile', FILE_LIST_FILENAME],
    ['the recipe', 'writeFile', `${INDEX_CONFIG_FILENAME}.tmp`],
    ['the rename of the recipe', 'rename', `${INDEX_CONFIG_FILENAME}.tmp`],
  ] as const)(
    'should leave no directory of its own behind when %s fails, and every other as it is',
    async (_what, method, filename) => {
      await saveIndex(testRecipe(), 1, [])
      fs.outputFileSync(upath.join(INDEX_DATA_DIRPATH, '2', FILE_LIST_FILENAME), 'of another build')
      failFsPromise(method, filename)
      await expect(saveIndex(testRecipe(), 3, ['/a'])).rejects.toThrow('ENOSPC')
      expect(fs.readdirSync(INDEX_DATA_DIRPATH).sort()).toEqual(['1', '2'])
    }
  )

  it('should fail by why it could not write, also when what it wrote cannot be deleted', async () => {
    vi.spyOn(nodeFs.promises, 'writeFile').mockRejectedValue(new Error('ENOSPC: no space left on device') as never)
    vi.spyOn(nodeFs.promises, 'rm').mockRejectedValue(new Error('EPERM: in use') as never)
    await expect(saveIndex(testRecipe(), 1, [])).rejects.toThrow('ENOSPC')
  })

  it('should keep the index that it completed when the older ones cannot be listed', async () => {
    vi.spyOn(nodeFs.promises, 'readdir').mockRejectedValue(new Error('EIO: cannot list') as never)
    await expect(saveIndex(testRecipe(), 1, [])).rejects.toThrow('EIO')
    expect(findIndexes()).toEqual([upath.join(INDEX_DATA_DIRPATH, '1')])
  })

  it('should delete the indexes that are no longer needed', async () => {
    for (const startedAt of [1, 2, 3]) {
      await saveIndex(testRecipe(), startedAt, [])
    }
    expect(fs.readdirSync(INDEX_DATA_DIRPATH).sort()).toEqual(['2', '3'])
  })
})
