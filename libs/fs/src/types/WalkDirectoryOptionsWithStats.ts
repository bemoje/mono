import type { WalkDirectoryOptions } from './WalkDirectoryOptions'

/**
 * Options for walkDirectory that return each path with its stats.
 */
export interface WalkDirectoryOptionsWithStats extends WalkDirectoryOptions {
  stats: true
}
