import { createHash } from 'node:crypto'
import fs from 'fs-extra'

/**
 * The SHA-256 of a file's content, in hex.
 */
export async function hashFile(filepath: string): Promise<string> {
  return createHash('sha256')
    .update(await fs.readFile(filepath))
    .digest('hex')
}
