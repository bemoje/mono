import { getOS } from './getOS'
import os from 'os'
import upath from 'upath'

/**
 * Get the app data path, depending on the current OS (win, osx, linux).
 */
export function getAppDataPath(...paths: string[]): string {
  let result = process.env.APPDATA
  if (!result) {
    const OS = getOS()
    switch (OS) {
      case 'windows': {
        result = upath.join(os.homedir(), 'AppData', 'Roaming')

        break
      }
      case 'osx': {
        result = upath.join(os.homedir(), 'Library', 'Application Support')

        break
      }
      case 'linux': {
        result = upath.join(os.homedir(), '.config')

        break
      }
      default: {
        throw new Error('Could not find an appropriate app data path')
      }
    }
  }
  if (!paths.length) {
    return result
  }
  if (paths[0] === os.homedir()) {
    paths[0] = `.${paths[0]}`
  }
  return upath.join(result, ...paths)
}
