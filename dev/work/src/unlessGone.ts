import { isFileSystemError } from './fileSystemError'
import { toError } from '@bemoje/fn/toError'

/** What `read` gives; none when what it reads is not there. Any other error is thrown. */
export function unlessGone<T>(read: () => T): T | undefined {
  try {
    return read()
  } catch (error) {
    if (isFileSystemError(error) && error.code === 'ENOENT') {
      return undefined
    }
    throw toError(error)
  }
}
