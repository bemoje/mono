import fs from 'fs-extra'
import { isNotThereError } from '../../util/isNotThereError'
import { isUnreadableError } from '../../util/isUnreadableError'
import { toError } from '@bemoje/object/toError'

/** Whether a link leads to a file: not to a directory, to nothing, or to what cannot be read. */
export function leadsToFile(linkpath: string): boolean {
  try {
    return fs.statSync(linkpath).isFile()
  } catch (error) {
    const failure = toError(error)
    if (!isNotThereError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return false
  }
}
