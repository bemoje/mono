import fs from 'fs-extra'
import { getFileAge } from './getFileAge'
import { isDeadPathError } from './internal/isDeadPathError'
import { toError } from '@bemoje/object/toError'

/**
 * Delete files older than a given timestamp. A link that leads nowhere has no age, and is left.
 * @param dp The dirpath to a folder in which to delete files from
 * @param ageThreshold The age in milliseconds to compare against
 */
export async function deleteOlderThan(dp: string, ageThreshold: number) {
  const files = await fs.readdir(dp)
  for (const file of files) {
    if (await isOlderThan(`${dp}/${file}`, ageThreshold)) {
      await fs.remove(`${dp}/${file}`)
    }
  }
}

/** Not so for a path that leads nowhere, as a dead link or a file that is gone since the folder was read. */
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
