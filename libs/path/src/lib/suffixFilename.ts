import basename from '../internal/basename'
import dirname from '../internal/dirname'
import joinSafe from '../internal/joinSafe'

/**
 * Append string to the end of the filename.
 *
 * @example ```ts
 * path.suffixFilename('path/to/file-name.ext', '-old')
 * // => path/to/file-name-old.ext
 * ```
 */
export function suffixFilename(filePath: string, suffix: string) {
  const split = basename(filePath).split('.')
  split[0] += suffix
  return joinSafe(dirname(filePath), split.join('.'))
}
