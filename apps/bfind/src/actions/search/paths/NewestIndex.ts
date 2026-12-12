import type { Config } from '../../../config'
import { INDEX_LOG_FILEPATH } from '../../../constants'
import type { LiveIndex } from './LiveIndex'
import type { SearchOptions } from '../SearchOptions'
import { createPathSearch } from './createPathSearch'
import { findIndexes } from '../../../indexStore/findIndexes'
import { isIndexBeingBuilt } from '../../../indexStore/isIndexBeingBuilt'
import { isIndexOutdated } from '../../../indexStore/isIndexOutdated'
import { startBackgroundIndex } from '../../../indexStore/startBackgroundIndex'

/** How often it looks for a newer index, and whether one is being built. */
const POLL_MS = 500

/**
 * The newest index, kept the newest: when there is none or it is outdated as this is made, a build of it starts in
 * the background, and when a build ends (this one, or that of another process), the index it made is the one
 * searched. `onChange` is called when the index or what `status` tells changed. It looks for a newer index until
 * `close`.
 */
export class NewestIndex implements LiveIndex {
  private readonly config: Config
  private open: { dirpath: string; search: (options: SearchOptions) => string[] } | undefined
  private isBuilding: boolean
  /** By the build that this index started. */
  private isBuildingHere = false
  private hasFailed = false
  private readonly timer: ReturnType<typeof setInterval>

  constructor(config: Config, onChange: () => void) {
    this.config = config
    this.openNewest()
    if ((!this.open || isIndexOutdated(config, this.open.dirpath)) && !isIndexBeingBuilt()) {
      this.buildInBackground()
    }
    this.isBuilding = this.isBuildRunning()
    this.timer = setInterval(() => {
      const wasBuilding = this.isBuilding
      const hadFailed = this.hasFailed
      this.isBuilding = this.isBuildRunning()
      if (this.openNewest() || this.isBuilding !== wasBuilding || this.hasFailed !== hadFailed) {
        onChange()
      }
    }, POLL_MS)
  }

  search(options: SearchOptions): string[] | undefined {
    return this.open?.search(options)
  }

  status(): string | undefined {
    if (this.hasFailed) {
      return `The index could not be built: see ${INDEX_LOG_FILEPATH}`
    }
    if (!this.open) {
      return 'Building the index: the search starts when it is done...'
    }
    return this.isBuilding ? 'Updating the index...' : undefined
  }

  failed(): boolean {
    return this.hasFailed
  }

  close(): void {
    clearInterval(this.timer)
  }

  /** By the build that this index started, or by that of another process. */
  private isBuildRunning(): boolean {
    return this.isBuildingHere || isIndexBeingBuilt()
  }

  /** Opens the newest index, unless it is the one that is open: whether it did. */
  private openNewest(): boolean {
    const dirpath = findIndexes()[0]
    if (!dirpath || dirpath === this.open?.dirpath) {
      return false
    }
    this.open = { dirpath, search: createPathSearch(this.config, dirpath) }
    this.hasFailed = false
    return true
  }

  private buildInBackground(): void {
    const ended = (code: number | null) => {
      this.isBuildingHere = false
      this.hasFailed = code !== 0
    }
    this.isBuildingHere = true
    startBackgroundIndex()
      .on('exit', ended)
      .on('error', () => {
        return ended(null)
      })
  }
}
