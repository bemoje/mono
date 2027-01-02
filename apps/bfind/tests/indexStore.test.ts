import { INDEX_BUILD_ABANDONED_AFTER_MS } from '../src/constants'
import { INDEX_CONFIG_FILENAME } from '../src/constants'
import { INDEX_DATA_DIRPATH } from '../src/constants'
import { INDEX_LOCK_FILEPATH } from '../src/constants'
import { acquireIndexLock } from '../src/indexStore/acquireIndexLock'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findIndexes } from '../src/indexStore/findIndexes'
import { IGNORED_BY_DEFAULT_BEFORE } from './helpers/ignoredByDefaultBefore'
import fs from 'fs-extra'
import nodeFs from 'node:fs'
import { isIndexBeingBuilt } from '../src/indexStore/isIndexBeingBuilt'
import { isIndexOutdated } from '../src/indexStore/isIndexOutdated'
import { INDEX_VERSION } from '../src/indexStore/INDEX_VERSION'
import { it } from 'vitest'
import { pruneIndexes } from '../src/indexStore/pruneIndexes'
import { testRecipe } from './helpers/testRecipe'
import { testIndexCommand } from './helpers/testIndexCommand'
import { wordsToBuildAnew } from '../src/indexStore/wordsToBuildAnew'
import { readIndexRecipe } from '../src/indexStore/readIndexRecipe'
import upath from 'upath'
import { vi } from 'vitest'
import { emptyWhenFree } from './helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

/** Makes the directory of an index: one that is complete has what it was built by. */
function makeIndex(name: string, isComplete = true, recipe: object = testRecipe()): string {
  const dirpath = upath.join(INDEX_DATA_DIRPATH, name)
  fs.outputFileSync(upath.join(dirpath, 'files.txt'), '[]')
  if (isComplete) {
    fs.writeJsonSync(upath.join(dirpath, INDEX_CONFIG_FILENAME), recipe)
  }
  return dirpath
}

const indexNames = () => {
  return fs.readdirSync(INDEX_DATA_DIRPATH).sort()
}

beforeEach(() => {
  return emptyWhenFree(appData)
})
afterEach(() => {
  return vi.restoreAllMocks()
})

describe(findIndexes.name, () => {
  it('should find none before one is built', () => {
    expect(findIndexes()).toEqual([])
  })

  it('should give the complete indexes, the newest first by the number of their name', () => {
    const [nine, ten] = [makeIndex('9'), makeIndex('10')]
    makeIndex('11', false)
    expect(findIndexes()).toEqual([ten, nine])
  })

  it('should not take what is not named by a time for an index', () => {
    makeIndex('junk')
    makeIndex('12.tmp')
    expect(findIndexes()).toEqual([])
  })
})

describe(pruneIndexes.name, () => {
  it('should keep the two newest complete indexes, and delete the older ones', async () => {
    for (const name of ['1', '2', '3', '4']) {
      makeIndex(name)
    }
    await pruneIndexes()
    expect(indexNames()).toEqual(['3', '4'])
  })

  it('should keep an index that is being built, and delete one that was given up', async () => {
    const started = Date.now()
    makeIndex(String(started), false)
    makeIndex(String(started - INDEX_BUILD_ABANDONED_AFTER_MS - 1), false)
    await pruneIndexes()
    expect(indexNames()).toEqual([String(started)])
  })

  it('should go on when one cannot be deleted, and delete it after a later build', async () => {
    for (const name of ['1', '2', '3', '4']) {
      makeIndex(name)
    }
    vi.spyOn(nodeFs.promises, 'rm').mockRejectedValueOnce(new Error('EBUSY: in use'))
    await pruneIndexes()
    expect(indexNames()).toEqual(['1', '3', '4'])
    await pruneIndexes()
    expect(indexNames()).toEqual(['3', '4'])
  })

  it('should delete what is no index', async () => {
    makeIndex('5')
    makeIndex('junk')
    fs.writeFileSync(upath.join(INDEX_DATA_DIRPATH, 'stray.txt'), '')
    await pruneIndexes()
    expect(indexNames()).toEqual(['5'])
  })
})

describe(isIndexOutdated.name, () => {
  const { defaults } = testRecipe()

  it('should be up to date when it is new and built by the defaults as they are', () => {
    expect(isIndexOutdated(10, defaults, makeIndex('1'))).toBe(false)
  })

  it('should be outdated from the age that is allowed, to the minute', () => {
    const dirpath = makeIndex('1')
    const built = new Date(Date.now() - 10 * 60_000)
    fs.utimesSync(upath.join(dirpath, INDEX_CONFIG_FILENAME), built, built)
    expect(isIndexOutdated(10, defaults, dirpath)).toBe(true)
    expect(isIndexOutdated(11, defaults, dirpath)).toBe(false)
  })

  it('should always be outdated when zero minutes are allowed, also in the instant it is written', () => {
    const dirpath = makeIndex('1')
    // The time of a file is finer than that of the clock, so it can be ahead of it
    const ahead = new Date(Date.now() + 1000)
    fs.utimesSync(upath.join(dirpath, INDEX_CONFIG_FILENAME), ahead, ahead)
    expect(isIndexOutdated(0, defaults, dirpath)).toBe(true)
    expect(isIndexOutdated(1, defaults, dirpath)).toBe(false)
  })

  it.each([
    ['a list', { ignore: ['*.ts'] }],
    ['the roots', { include: ['/elsewhere'] }],
  ])('should be outdated when the default of %s is no longer that of the build', (_what, changed) => {
    expect(isIndexOutdated(10, { ...defaults, ...changed }, makeIndex('1'))).toBe(true)
  })

  it('should be outdated for an index that was built with the case of the config, which it has no more', () => {
    const recipe = testRecipe()
    const before = { ...recipe, defaults: { ...recipe.defaults, caseInsensitive: true } }
    expect(isIndexOutdated(10, defaults, makeIndex('1', true, before))).toBe(true)
  })

  it('should not be outdated by what was given to the build, beside the defaults', () => {
    const recipe = testRecipe({ ignore: ['*.ts'] }, ['--ignore', '*.ts'])
    expect(isIndexOutdated(10, defaults, makeIndex('1', true, recipe))).toBe(false)
  })

  it('should be outdated for an index of an earlier version, as one from before there was one', () => {
    const { version: _, ...before } = testRecipe()
    expect(isIndexOutdated(10, defaults, makeIndex('1', true, before))).toBe(true)
  })

  it('should be up to date for an index of a later version, which that version would build anew else', () => {
    const recipe = { ...testRecipe(), version: INDEX_VERSION + 1 }
    expect(isIndexOutdated(10, defaults, makeIndex('1', true, recipe))).toBe(false)
  })

  it('should be outdated for an index of the shape before, which has no defaults', () => {
    const dirpath = makeIndex('1', true, { include: ['/a'], caseInsensitive: true })
    expect(isIndexOutdated(10, defaults, dirpath)).toBe(true)
    expect(readIndexRecipe(dirpath).given).toBeUndefined()
  })
})

describe(wordsToBuildAnew.name, () => {
  const wordsOf = (given: string[]) => {
    return wordsToBuildAnew(makeIndex('1', true, testRecipe({}, given)), testIndexCommand())
  }

  it('should give the options that the index was given', () => {
    const given = ['--ignore', 'tmp/', '!.git/', '--no-include-PATH']
    expect(wordsOf(given)).toEqual(given)
  })

  it('should drop those that the options of now cannot read', () => {
    // also one that is gone, which a build answers with what to write
    expect(wordsOf(['--gone', 'x', '--include', '/a', '--rootdirs', '/b', '--no-include'])).toEqual([
      '--include',
      '/a',
    ])
  })

  it('should give those of an index of before by the names of now, and a `|` of it as the character', () => {
    const given = ['--rootdirs=/a|b', '--no-rootdirs-include-path', '--ignore', 'c|d', '!*.log|e']
    const before = { ...testRecipe({}, given), version: 2 }
    expect(wordsToBuildAnew(makeIndex('1', true, before), testIndexCommand())).toEqual([
      '--without-default-include',
      '--include',
      '/a[|]b',
      '--no-include-PATH',
      '--ignore',
      'c[|]d',
      '!*.log|e',
    ])
  })

  it('should name what bfind ignored by default for an index of the shape before, which does not say', () => {
    expect(wordsToBuildAnew(makeIndex('1', true, {}), testIndexCommand())).toEqual([
      '--ignored-by-default-before',
      ...IGNORED_BY_DEFAULT_BEFORE,
    ])
  })

  it('should name what an index of before left out by the defaults of then, and no other', () => {
    const before = { ...testRecipe({ ignore: ['node_modules/', 'mine/'] }), version: 3 }
    expect(wordsToBuildAnew(makeIndex('1', true, before), testIndexCommand())).toEqual([
      '--ignored-by-default-before',
      'node_modules/',
    ])
  })

  it('should keep naming it for the index that this built', () => {
    const given = ['--ignored-by-default-before', 'node_modules/']
    expect(wordsOf(given)).toEqual(given)
  })

  it('should name nothing ignored for an index of now', () => {
    const recipe = testRecipe({ ignore: ['node_modules/'] })
    expect(wordsToBuildAnew(makeIndex('1', true, recipe), testIndexCommand())).toEqual([])
  })
})

describe(acquireIndexLock.name, () => {
  it('should give the lock to one at a time, and again once it is given back', () => {
    const release = acquireIndexLock()
    expect(release).toBeTypeOf('function')
    expect(acquireIndexLock()).toBeUndefined()
    release?.()
    expect(acquireIndexLock()).toBeTypeOf('function')
  })

  it('should write the id of the process that has the lock', () => {
    acquireIndexLock()
    expect(fs.readFileSync(INDEX_LOCK_FILEPATH, 'utf8')).toBe(String(process.pid))
  })

  it('should take the lock that a process which no longer runs left', () => {
    fs.writeFileSync(INDEX_LOCK_FILEPATH, '12345')
    vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('no such process'), { code: 'ESRCH' })
    })
    expect(acquireIndexLock()).toBeTypeOf('function')
    expect(fs.readFileSync(INDEX_LOCK_FILEPATH, 'utf8')).toBe(String(process.pid))
  })
})

describe(isIndexBeingBuilt.name, () => {
  const lockOf = (pid: string) => {
    return fs.writeFileSync(INDEX_LOCK_FILEPATH, pid)
  }

  it('should not be built without a lock', () => {
    expect(isIndexBeingBuilt()).toBe(false)
  })

  it('should be built while the process of the lock runs', () => {
    lockOf(String(process.pid))
    expect(isIndexBeingBuilt()).toBe(true)
  })

  it('should be built by a process that may not be signalled, and not by one that is not there', () => {
    lockOf('12345')
    const kill = vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('not permitted'), { code: 'EPERM' })
    })
    expect(isIndexBeingBuilt()).toBe(true)
    kill.mockImplementation(() => {
      throw Object.assign(new Error('no such process'), { code: 'ESRCH' })
    })
    expect(isIndexBeingBuilt()).toBe(false)
  })

  it('should be built when the lock is there and not written yet', () => {
    lockOf('')
    expect(isIndexBeingBuilt()).toBe(true)
  })

  it('should not be built by a lock older than a build is given', () => {
    lockOf(String(process.pid))
    const taken = new Date(Date.now() - INDEX_BUILD_ABANDONED_AFTER_MS - 1000)
    fs.utimesSync(INDEX_LOCK_FILEPATH, taken, taken)
    expect(isIndexBeingBuilt()).toBe(false)
  })

  it('should throw for a lock that fails to be read by other than the file system', () => {
    lockOf(String(process.pid))
    vi.spyOn(nodeFs, 'readFileSync').mockImplementation(() => {
      throw new TypeError('broken')
    })
    expect(() => {
      isIndexBeingBuilt()
    }).toThrow('broken')
  })
})
