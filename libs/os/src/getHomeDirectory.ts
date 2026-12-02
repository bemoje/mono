import fs from 'fs-extra'
import pathe from 'pathe'

/**
 * Returns the home directory of the current user.
 */
export function getHomeDirectory(...paths: string[]): string {
  const result = process.env.HOME || process.env.USERPROFILE
  if (!result) {
    throw new Error('Home directory not found')
  }
  return pathe.join(fs.realpathSync(result), ...paths)
}
