import fs from 'fs-extra'
import type * as example from '../examples/getFileAge.example'

/**
 * Milliseconds since a file was created.
 *
 * @see {@link example}
 */
export async function getFileAge(filepath: string): Promise<number> {
  const stats = await fs.stat(filepath)
  const time = stats.ctimeMs || stats.birthtimeMs || stats.mtimeMs
  return Date.now() - time
}
