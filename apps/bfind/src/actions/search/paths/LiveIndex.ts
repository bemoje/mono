import type { SearchOptions } from '../SearchOptions'

/**
 * The index as a search that is open uses it: it is the newest one, also after a build in the background. A search
 * depends on this and not on what keeps the index the newest, so a test gives it an index of its own.
 */
export interface LiveIndex {
  /** The paths found, or nothing while there is no index yet. */
  search(options: SearchOptions): string[] | undefined
  /** What to tell the user about the index: that it is being built, or could not be. */
  status(): string | undefined
  /** Whether the last build of the index failed. */
  failed(): boolean
  /** Lists the directories that the searched index includes. The list is empty while there is no index. */
  includes(): readonly string[]
  /** Stops looking for a newer index. */
  close(): void
}
