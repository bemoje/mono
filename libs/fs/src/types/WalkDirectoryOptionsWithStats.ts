import type { WalkDirectoryOptions } from './WalkDirectoryOptions'

/**
 * Options of a directory walk that gives each path with its stats.
 */
export interface WalkDirectoryOptionsWithStats extends WalkDirectoryOptions {
  stats: true
}
