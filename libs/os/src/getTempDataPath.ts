import fs from 'fs-extra'
import os from 'os'
import pathe from 'pathe'

/**
 * Returns a path to the os tmpdir location.
 */
export const getTempDataPath = function getTempDataPath(...paths: string[]): string {
  const result = fs.realpathSync(os.tmpdir())
  return pathe.join(fs.realpathSync(result), ...paths)
}
