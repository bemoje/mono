import { EventEmitter } from 'node:events'
import { INDEX_LOCK_FILEPATH } from '../../../../src/constants'
import { INDEX_LOG_FILEPATH } from '../../../../src/constants'
import type { IndexRecipe } from '../../../../src/indexStore/IndexRecipe'
import { NewestIndex } from '../../../../src/actions/search/paths/NewestIndex'
import { indexRecipeOf } from '../../../../src/actions/buildIndex/indexRecipeOf'
import { addIndexOptions } from '../../../../src/actions/buildIndex/addIndexOptions'
import { Command } from '@bemoje/cli/Command'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { saveIndex } from '../../../../src/actions/buildIndex/saveIndex'
import { testIndexCommand } from '../../../helpers/testIndexCommand'
import { testRecipe } from '../../../helpers/testRecipe'
import upath from 'upath'
import { vi } from 'vitest'
import { emptyWhenFree } from '../../../helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

/** The builds that were started in the background: no process in a test, each ends when the test says so. */
const builds = vi.hoisted(() => {
  return { started: [] as EventEmitter[], words: [] as unknown[] }
})

vi.mock('../../../../src/indexStore/startBackgroundIndex', () => {
  return {
    startBackgroundIndex: (words: string[]) => {
      builds.words.push(words)
      const build = new EventEmitter()
      builds.started.push(build)
      return build
    },
  }
})

const POLL_MS = 500
const BUILDING = 'Building the index: the search starts when it is done...'
const UPDATING = 'Updating the index...'

// The index holds absolute paths: below the root, which each search here covers
const [APP, INDEX, OLD, NEW] = ['/a/app.ts', '/a/index.ts', '/old/index.ts', '/new/index.ts'].map((fspath) => {
  return upath.resolve(fspath)
})

describe(NewestIndex.name, () => {
  const onChange = vi.fn()
  /** The indexes opened in a test: each is closed after it. */
  const opened: { close(): void }[] = []
  const open = (reindexAfterMinutes = 10) => {
    const index = new NewestIndex({ reindexAfterMinutes, indexCommand: testIndexCommand() }, onChange)
    opened.push(index)
    return index
  }
  const poll = () => {
    return vi.advanceTimersByTime(POLL_MS)
  }

  beforeEach(async () => {
    await emptyWhenFree(appData)
    builds.started = []
    builds.words = []
    onChange.mockReset()
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  })
  afterEach(() => {
    opened.splice(0).forEach((index) => {
      return index.close()
    })
    vi.useRealTimers()
  })

  it('should search the index that is there, and build none when it is up to date', async () => {
    await saveIndex(testRecipe(), Date.now(), [INDEX, APP])
    const index = open()
    expect(index.search({ cwd: '/', anywhereGlobs: ['index'] })).toEqual([INDEX])
    expect([index.status(), index.failed()]).toEqual([undefined, false])
    expect(builds.started).toHaveLength(0)
    poll()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should drop what it kept of the terms when a newer index is opened', async () => {
    await saveIndex(testRecipe(), Date.now() - 1000, [INDEX, APP])
    const upkeep = { reindexAfterMinutes: 10, indexCommand: testIndexCommand(), keepTermResults: true }
    const index = new NewestIndex(upkeep, onChange)
    opened.push(index)
    const search = () => {
      return index.search({ cwd: '/', anywhereGlobs: ['index'] })
    }
    expect(search()).toEqual([INDEX])
    await saveIndex(testRecipe(), Date.now(), [OLD, NEW])
    poll()
    expect(search()).toEqual([OLD, NEW])
  })

  it('should build the index when there is none, and search it once it is there', async () => {
    const index = open()
    expect(builds.started).toHaveLength(1)
    expect(index.search({ cwd: '/', anywhereGlobs: ['index'] })).toBeUndefined()
    expect(index.status()).toBe(BUILDING)

    await saveIndex(testRecipe(), Date.now(), [INDEX])
    poll()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(index.search({ cwd: '/', anywhereGlobs: ['index'] })).toEqual([INDEX])
    expect(index.status()).toBe(UPDATING)

    builds.started[0].emit('exit', 0)
    poll()
    expect(onChange).toHaveBeenCalledTimes(2)
    expect([index.status(), index.failed()]).toEqual([undefined, false])
  })

  it('should search an outdated index while it builds a new one, then the new one', async () => {
    await saveIndex(testRecipe(), 1, [OLD])
    const index = open(0)
    expect(builds.started).toHaveLength(1)
    expect(index.search({ cwd: '/', anywhereGlobs: ['index'] })).toEqual([OLD])
    expect(index.status()).toBe(UPDATING)

    await saveIndex(testRecipe(), 2, [NEW])
    builds.started[0].emit('exit', 0)
    poll()
    expect(index.search({ cwd: '/', anywhereGlobs: ['index'] })).toEqual([NEW])
    expect(index.status()).toBeUndefined()
  })

  it('should build anew with the options that the index was given, and name what it includes and does not ignore', async () => {
    const given = ['--include', '/a', '--ignore', 'tmp/']
    await saveIndex(testRecipe({ include: ['/a', '/tmp'], ignore: ['tmp/'] }, given), 1, [OLD])
    const index = open(0)
    expect(builds.words).toEqual([given])
    expect(index.includes()).toEqual(['/a'])
  })

  it('should build an index of before anew once, by the names of now, and not at the search after', async () => {
    const recipe = testRecipe({}, ['--rootdirs', '/a'])
    // the settings of then had other names
    const ofThen = { rootdirs: ['/a'], ignore: ['node_modules/'] }
    const before = { ...recipe, version: 2, settings: ofThen, defaults: ofThen }
    await saveIndex(before as unknown as IndexRecipe, 1, [OLD])
    open()
    const words = ['--without-default-include', '--include', '/a', '--ignored-by-default-before', 'node_modules/']
    expect(builds.words).toEqual([words])

    // the build that those words start
    const anew = indexRecipeOf({ cmd: addIndexOptions(new Command('index')), argv: builds.words[0] as string[] })
    // the home directory is in neither
    expect(anew.settings).toMatchObject({ include: [upath.resolve('/a')], ignore: ['node_modules/'] })
    await saveIndex(anew, 2, [NEW])
    builds.started[0].emit('exit', 0)
    poll()
    open()
    expect(builds.started).toHaveLength(1)
  })

  it('should build anew when a default of the index is no longer that of the build', async () => {
    const recipe = testRecipe()
    await saveIndex({ ...recipe, defaults: { ...recipe.defaults, include: ['/before'] } }, 1, [OLD])
    open()
    expect(builds.words).toEqual([[]])
  })

  it('should build with the defaults, and name no include, when there is no index', () => {
    const index = open()
    expect(builds.words).toEqual([[]])
    expect(index.includes()).toEqual([])
  })

  it('should say that the index could not be built when the build fails, or cannot be started', () => {
    for (const end of [
      (build: EventEmitter) => {
        return build.emit('exit', 1)
      },
      (build: EventEmitter) => {
        return build.emit('error', new Error('x'))
      },
    ]) {
      const index = open()
      end(builds.started.at(-1)!)
      expect(index.failed()).toBe(true)
      expect(index.status()).toBe(`The index could not be built: see ${INDEX_LOG_FILEPATH}`)
      onChange.mockReset()
      poll()
      expect(onChange).toHaveBeenCalled()
    }
  })

  it('should not build while another process does, and search the index that it makes', async () => {
    fs.outputFileSync(INDEX_LOCK_FILEPATH, String(process.pid))
    const index = open()
    expect(builds.started).toHaveLength(0)
    expect(index.status()).toBe(BUILDING)

    await saveIndex(testRecipe(), Date.now(), [INDEX])
    fs.rmSync(INDEX_LOCK_FILEPATH)
    poll()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(index.search({ cwd: '/' })).toEqual([INDEX])
    expect(index.status()).toBeUndefined()
  })

  it('should build anew an index older than the minutes that it is told later, one build at a time', async () => {
    await saveIndex(testRecipe(), Date.now(), [OLD])
    const index = open()
    index.buildIfAged(5)
    expect(builds.started).toHaveLength(0)
    index.buildIfAged(0)
    index.buildIfAged(0)
    expect(builds.started).toHaveLength(1)
    expect(index.status()).toBe(UPDATING)
    builds.started[0].emit('exit', 0)
    poll()
    expect(onChange).toHaveBeenCalledOnce()
    expect(index.status()).toBeUndefined()
  })

  it('should not look for a newer index once it is closed', async () => {
    const index = open()
    index.close()
    await saveIndex(testRecipe(), Date.now(), [INDEX])
    poll()
    expect(onChange).not.toHaveBeenCalled()
    expect(index.search({})).toBeUndefined()
  })
})
