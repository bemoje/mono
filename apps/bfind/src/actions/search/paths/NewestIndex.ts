import { INDEX_LOG_FILEPATH } from '../../../constants'
import type { LiveIndex } from './LiveIndex'
import { PathFilter } from '../../buildIndex/PathFilter'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { SearchOptions } from '../SearchOptions'
import { createPathSearch } from './createPathSearch'
import { findIndexes } from '../../../indexStore/findIndexes'
import { indexDefaultsOf } from '../../../indexStore/indexDefaultsOf'
import { isIndexBeingBuilt } from '../../../indexStore/isIndexBeingBuilt'
import { isIndexOutdated } from '../../../indexStore/isIndexOutdated'
import { readIndexRecipe } from '../../../indexStore/readIndexRecipe'
import { startBackgroundIndex } from '../../../indexStore/startBackgroundIndex'
import { wordsToBuildAnew } from '../../../indexStore/wordsToBuildAnew'

const POLL_MS = 500

/**
 * The newest index, kept the newest: when there is none or it is outdated as this is made, a build of it starts in
 * the background, and when a build ends (this one, or that of another process), the index it made is the one
 * searched. It looks for a newer index until it is closed. A build that it starts is given what the index it has was
 * given.
 */
export class NewestIndex implements LiveIndex {
  private open: { dirpath: string; search: (options: SearchOptions) => string[] } | undefined
  private readonly indexCommand: ICommand
  private readonly keepTermResults: boolean
  private isBuilding = false
  private isBuildingHere = false
  private hasFailed = false
  private readonly timer: ReturnType<typeof setInterval>

  constructor(
    {
      reindexAfterMinutes,
      indexCommand,
      keepTermResults = false,
    }: {
      /** an index older than this is outdated */
      reindexAfterMinutes: number
      /** the command that builds the index */
      indexCommand: ICommand
      /** keep what each term of a search found, for the next one */
      keepTermResults?: boolean
    },
    /** Called when the index or what is told of it changed. */
    onChange: () => void
  ) {
    this.indexCommand = indexCommand
    this.keepTermResults = keepTermResults
    this.openNewest()
    this.buildIfAged(reindexAfterMinutes)
    this.timer = setInterval(() => {
      const wasBuilding = this.isBuilding
      const hadFailed = this.hasFailed
      this.isBuilding = this.isBuildRunning()
      if (this.openNewest() || this.isBuilding !== wasBuilding || this.hasFailed !== hadFailed) {
        onChange()
      }
    }, POLL_MS)
  }

  /** Starts a build in the background when the index is outdated, or older than the minutes, unless one runs. */
  buildIfAged(reindexAfterMinutes: number): void {
    const defaults = indexDefaultsOf(this.indexCommand)
    const isOutdated = !this.open || isIndexOutdated(reindexAfterMinutes, defaults, this.open.dirpath)
    if (isOutdated && !this.isBuildRunning()) {
      this.buildInBackground()
    }
    this.isBuilding = this.isBuildRunning()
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

  includes(): readonly string[] {
    const { settings } = this.open ? readIndexRecipe(this.open.dirpath) : {}
    // an include may be ignored, such as the home directory
    return settings?.include?.filter(new PathFilter(settings, () => {}).dir) ?? []
  }

  close(): void {
    clearInterval(this.timer)
  }

  // Started here, or by another process
  private isBuildRunning(): boolean {
    return this.isBuildingHere || isIndexBeingBuilt()
  }

  // Returns whether it did: not when the newest is the one that is open
  private openNewest(): boolean {
    const dirpath = findIndexes()[0]
    if (!dirpath || dirpath === this.open?.dirpath) {
      return false
    }
    this.open = { dirpath, search: createPathSearch(dirpath, { keepTermResults: this.keepTermResults }) }
    this.hasFailed = false
    return true
  }

  private buildInBackground(): void {
    const ended = (code: number | null) => {
      this.isBuildingHere = false
      this.hasFailed = code !== 0
    }
    this.isBuildingHere = true
    startBackgroundIndex(this.open ? wordsToBuildAnew(this.open.dirpath, this.indexCommand) : [])
      .on('exit', ended)
      .on('error', () => {
        return ended(null)
      })
  }
}
