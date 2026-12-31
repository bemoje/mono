import fs from 'fs-extra'
import { getFileAge } from './getFileAge'
import { isDeadPathError } from './isDeadPathError'
import { toError } from '@bemoje/fn/toError'

/**
 * Delete files older than a given timestamp. A link that leads nowhere has no age, and is left.
 */
export async function deleteOlderThan(
  /** The path of the directory to delete files from. */
  dp: string,
  /** In milliseconds. */
  ageThreshold: number
): Promise<void> {
  const files = await fs.readdir(dp)
  for (const file of files) {
    if (await isOlderThan(`${dp}/${file}`, ageThreshold)) {
      await fs.remove(`${dp}/${file}`)
    }
  }
}

// Not so for a path that leads nowhere, as a dead link or a file that is gone
// since the directory was read.
async function isOlderThan(filepath: string, ageThreshold: number): Promise<boolean> {
  try {
    return (await getFileAge(filepath)) > ageThreshold
  } catch (error) {
    if (isDeadPathError(error)) {
      return false
    }
    throw toError(error)
  }
}
