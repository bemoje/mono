import type { WalkDirectoryOptions } from './WalkDirectoryOptions'

/**
 * Options of a directory walk that gives each path with its stats.
 */
export type WalkDirectoryOptionsWithStats = WalkDirectoryOptions & {
  stats: true
}
