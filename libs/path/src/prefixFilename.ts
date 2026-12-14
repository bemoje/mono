import upath from 'upath'

/**
 * Append string to the beginning of the filename.
 *
 * @example ```ts
 * path.fileNameWithPrefix('path/to/file-name.ext', 'new-')
 * // => path/to/new-file-name.ext
 * ```
 */
export function prefixFilename(filePath: string, prefix: string) {
  const { dir, ext, name } = upath.parse(filePath)
  return upath.joinSafe(dir, prefix + name + ext)
}
