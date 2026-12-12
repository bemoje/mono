import type { Config } from '../../../config'
import { INDEX_LOG_FILEPATH } from '../../../constants'
import type { LiveIndex } from './LiveIndex'
import type { SearchOptions } from '../SearchOptions'
import { createPathSearch } from './createPathSearch'
import { findIndexes } from '../../../indexStore/findIndexes'
import { isIndexBeingBuilt } from '../../../indexStore/isIndexBeingBuilt'
import { isIndexOutdated } from '../../../indexStore/isIndexOutdated'
import { startBackgroundIndex } from '../../../indexStore/startBackgroundIndex'

/**
 * Opens the newest index, and keeps it the newest: when there is none or it is outdated, starts a build of it in the
 * background, and when a build ends (this one, or that of another process), searches the index it made. `onChange`
 * is called when the index or what `status` tells changed.
 */
/** How often it looks for a newer index, and whether one is being built. */
const POLL_MS = 500

export function openLiveIndex(config: Config, onChange: () => void): LiveIndex {
  let open: { dirpath: string; search: (options: SearchOptions) => string[] } | undefined
  let isBuilding = false
  let isBuildingHere = false
  let failed = false
  // By the build that this search started, or by that of another process
  const isBuildRunning = () => {
    return isBuildingHere || isIndexBeingBuilt()
  }

  const openNewest = (): boolean => {
    const dirpath = findIndexes()[0]
    if (!dirpath || dirpath === open?.dirpath) {
      return false
    }
    open = { dirpath, search: createPathSearch(config, dirpath) }
    failed = false
    return true
  }

  openNewest()
  if ((!open || isIndexOutdated(config, open.dirpath)) && !isIndexBeingBuilt()) {
    const ended = (code: number | null) => {
      isBuildingHere = false
      failed = code !== 0
    }
    isBuildingHere = true
    startBackgroundIndex()
      .on('exit', ended)
      .on('error', () => {
        return ended(null)
      })
  }
  isBuilding = isBuildRunning()

  const timer = setInterval(() => {
    const wasBuilding = isBuilding
    const wasFailed = failed
    isBuilding = isBuildRunning()
    if (openNewest() || isBuilding !== wasBuilding || failed !== wasFailed) {
      onChange()
    }
  }, POLL_MS)

  return {
    search: (options) => {
      return open?.search(options)
    },
    status: () => {
      if (failed) {
        return `The index could not be built: see ${INDEX_LOG_FILEPATH}`
      }
      if (!open) {
        return 'Building the index: the search starts when it is done...'
      }
      return isBuilding ? 'Updating the index...' : undefined
    },
    failed: () => {
      return failed
    },
    close: () => {
      return clearInterval(timer)
    },
  }
}
