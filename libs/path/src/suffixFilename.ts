import upath from 'upath'
import type * as example from '../examples/suffixFilename.example'

/**
 * Append string to the end of the filename.
 *
 * @see {@link example}
 */
export function suffixFilename(filePath: string, suffix: string): string {
  const { dir, ext, name } = upath.parse(filePath)
  return upath.joinSafe(dir, name + suffix + ext)
}
