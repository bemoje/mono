import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import fs from 'fs-extra'
import os from 'node:os'
import upath from 'upath'

/** The folders of `.cache` that a repo of this one has: four are a tool's own, two are not. */
const CACHE_DIRNAMES = ['eslint', 'prettier', 'knip', 'tsc', 'tasks', 'vitest'] as const
const CACHE_FILE = 'cache'

/**
 * A temporary folder for each test of the suite that calls it, with a file in each folder of `.cache`, removed after
 * the test: what a forced run may delete is never the `.cache` of this repo.
 */
export function useTempRootWithCaches(): {
  readonly path: string
  /** The folders of `.cache` that still hold their file, in the order they were made. */
  readonly cachesLeft: () => string[]
} {
  let current: string | undefined
  const rootOf = () => {
    if (!current) {
      throw new Error('useTempRootWithCaches: the path is there inside a test only')
    }
    return current
  }
  beforeEach(() => {
    current = upath.normalize(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'devkit-caches-'))))
    for (const name of CACHE_DIRNAMES) {
      fs.outputFileSync(upath.join(current, '.cache', name, CACHE_FILE), 'cached')
    }
  })
  afterEach(() => {
    fs.removeSync(rootOf())
    current = undefined
  })
  return {
    get path() {
      return rootOf()
    },
    cachesLeft: () => {
      return CACHE_DIRNAMES.filter((name) => {
        return fs.existsSync(upath.join(rootOf(), '.cache', name, CACHE_FILE))
      })
    },
  }
}
