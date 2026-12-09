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
export function openLiveIndex(config: Config, onChange: () => void): LiveIndex {
  let open: { dirpath: string; search: (o: SearchOptions) => string[] } | undefined
  let isBuilding = false
  let isBuildingHere = false
  let failed = false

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
      .on('error', () => ended(null))
  }
  isBuilding = isBuildingHere || isIndexBeingBuilt()

  const timer = setInterval(() => {
    const wasBuilding = isBuilding
    const wasFailed = failed
    isBuilding = isBuildingHere || isIndexBeingBuilt()
    if (openNewest() || isBuilding !== wasBuilding || failed !== wasFailed) {
      onChange()
    }
  }, 500)

  return {
    search: (o) => open?.search(o),
    status: () => {
      if (failed) {
        return `The index could not be built: see ${INDEX_LOG_FILEPATH}`
      }
      if (!open) {
        return 'Building the index: the search starts when it is done...'
      }
      return isBuilding ? 'Updating the index...' : undefined
    },
    failed: () => failed,
    close: () => clearInterval(timer),
  }
}
