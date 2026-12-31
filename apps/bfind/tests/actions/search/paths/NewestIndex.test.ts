import { EventEmitter } from 'node:events'
import { INDEX_LOCK_FILEPATH } from '../../../../src/constants'
import { INDEX_LOG_FILEPATH } from '../../../../src/constants'
import { NewestIndex } from '../../../../src/actions/search/paths/NewestIndex'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { saveIndex } from '../../../../src/actions/buildIndex/saveIndex'
import { testConfig } from '../../../helpers/testConfig'
import upath from 'upath'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

/** The builds that were started in the background: no process in a test, each ends when the test says so. */
const builds = vi.hoisted(() => {
  return { started: [] as EventEmitter[] }
})

vi.mock('../../../../src/indexStore/startBackgroundIndex', () => {
  return {
    startBackgroundIndex: () => {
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
  const config = testConfig({ reindexAfterMinutes: 10 })
  const onChange = vi.fn()
  /** The indexes opened in a test: each is closed after it. */
  const opened: { close(): void }[] = []
  const open = (settings = config) => {
    const index = new NewestIndex(settings, onChange)
    opened.push(index)
    return index
  }
  const poll = () => {
    return vi.advanceTimersByTime(POLL_MS)
  }

  beforeEach(() => {
    fs.emptyDirSync(appData)
    builds.started = []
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
    await saveIndex(config, Date.now(), [INDEX, APP])
    const index = open()
    expect(index.search({ cwd: '/', filepath: ['index'] })).toEqual([INDEX])
    expect([index.status(), index.failed()]).toEqual([undefined, false])
    expect(builds.started).toHaveLength(0)
    poll()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should build the index when there is none, and search it once it is there', async () => {
    const index = open()
    expect(builds.started).toHaveLength(1)
    expect(index.search({ cwd: '/', filepath: ['index'] })).toBeUndefined()
    expect(index.status()).toBe(BUILDING)

    await saveIndex(config, Date.now(), [INDEX])
    poll()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(index.search({ cwd: '/', filepath: ['index'] })).toEqual([INDEX])
    expect(index.status()).toBe(UPDATING)

    builds.started[0].emit('exit', 0)
    poll()
    expect(onChange).toHaveBeenCalledTimes(2)
    expect([index.status(), index.failed()]).toEqual([undefined, false])
  })

  it('should search an outdated index while it builds a new one, then the new one', async () => {
    const outdated = testConfig({ reindexAfterMinutes: 0 })
    await saveIndex(outdated, 1, [OLD])
    const index = open(outdated)
    expect(builds.started).toHaveLength(1)
    expect(index.search({ cwd: '/', filepath: ['index'] })).toEqual([OLD])
    expect(index.status()).toBe(UPDATING)

    await saveIndex(outdated, 2, [NEW])
    builds.started[0].emit('exit', 0)
    poll()
    expect(index.search({ cwd: '/', filepath: ['index'] })).toEqual([NEW])
    expect(index.status()).toBeUndefined()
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

    await saveIndex(config, Date.now(), [INDEX])
    fs.removeSync(INDEX_LOCK_FILEPATH)
    poll()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(index.search({ cwd: '/' })).toEqual([INDEX])
    expect(index.status()).toBeUndefined()
  })

  it('should not look for a newer index once it is closed', async () => {
    const index = open()
    index.close()
    await saveIndex(config, Date.now(), [INDEX])
    poll()
    expect(onChange).not.toHaveBeenCalled()
    expect(index.search({})).toBeUndefined()
  })
})
