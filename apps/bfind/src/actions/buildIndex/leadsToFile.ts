import fs from 'fs-extra'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/** Where Windows keeps the app execution aliases, such as `winget.exe`. */
const APP_ALIAS_DIRPATH = /\/Microsoft\/WindowsApps\//i

/**
 * Whether a link leads to a file: not to a directory, to nothing, or to what cannot be read. An app execution alias of
 * Windows counts as a file: it is a command that runs by its name, though it cannot be followed.
 */
export function leadsToFile(linkpath: string): boolean {
  try {
    return fs.statSync(linkpath).isFile()
  } catch (error) {
    const failure = toError(error)
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return isAppExecutionAlias(linkpath, failure)
  }
}

/** To follow an alias fails with `EACCES`, a link whose target there is no right to with `EPERM`. */
function isAppExecutionAlias(linkpath: string, error: Error): boolean {
  return (error as NodeJS.ErrnoException).code === 'EACCES' && APP_ALIAS_DIRPATH.test(upath.toUnix(linkpath))
}
