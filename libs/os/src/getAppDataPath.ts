import { getOS } from './getOS'
import os from 'os'
import pathe from 'pathe'

/**
 * Get the app data path, depending on the current OS (win, osx, linux).
 */
export function getAppDataPath(...paths: string[]) {
  let result = process.env.APPDATA
  if (!result) {
    const OS = getOS()
    switch (OS) {
      case 'windows': {
        result = pathe.join(os.homedir(), 'AppData', 'Roaming')

        break
      }
      case 'osx': {
        result = pathe.join(os.homedir(), 'Library', 'Application Support')

        break
      }
      case 'linux': {
        result = pathe.join(os.homedir(), '.config')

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
  return pathe.join(result, ...paths)
}
