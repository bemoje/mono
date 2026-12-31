import upath from 'upath'

/**
 * Append string to the beginning of the filename.
 */
export function prefixFilename(filePath: string, prefix: string): string {
  const { dir, ext, name } = upath.parse(filePath)
  return upath.joinSafe(dir, prefix + name + ext)
}
