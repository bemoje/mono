import type { WalkDirectoryOptions } from './WalkDirectoryOptions'

/**
 * Options for walkDirectory that return paths only, without stats.
 */
export interface WalkDirectoryOptionsWithoutStats extends WalkDirectoryOptions {
  stats?: false
}
