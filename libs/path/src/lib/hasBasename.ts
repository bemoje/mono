import type { Arrayable } from 'type-fest'
import basename from '../internal/basename'

/**
 * Checks if a file path has any of the specified basenames.
 */
export function hasBasename(tsFilepath: string, basenames: Arrayable<string>): boolean {
  return [basenames].flat(2).includes(basename(tsFilepath))
}
