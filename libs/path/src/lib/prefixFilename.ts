import basename from '../internal/basename'
import dirname from '../internal/dirname'
import joinSafe from '../internal/joinSafe'
import pathe from 'pathe'

/**
 * Append string to the beginning of the filename.
 *
 * @example ```ts
 * path.fileNameWithPrefix('path/to/file-name.ext', 'new-')
 * // => path/to/new-file-name.ext
 * ```
 */
export function prefixFilename(filePath: string, prefix: string) {
  // pathe takes the whole name of a dotfile for its extension, where node takes none: either way the prefix goes first
  const ext = pathe.extname(filePath)
  const fileNameWithoutExt = basename(filePath, ext)
  return joinSafe(dirname(filePath), prefix + fileNameWithoutExt + ext)
}
