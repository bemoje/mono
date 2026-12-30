import type { WalkDirectoryOptions } from './WalkDirectoryOptions'

/**
 * Options of a directory walk that gives paths only, without stats.
 */
export interface WalkDirectoryOptionsWithoutStats extends WalkDirectoryOptions {
  stats?: false
}
