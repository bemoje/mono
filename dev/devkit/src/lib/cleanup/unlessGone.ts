import { isNotFound } from './isNotFound'
import { toError } from '@bemoje/fn/toError'

/** What `read` resolves to; none when what it reads is not there. Any other error is thrown. */
export async function unlessGone<T>(read: Promise<T>): Promise<T | undefined> {
  try {
    return await read
  } catch (error) {
    if (isNotFound(error)) {
      return undefined
    }
    throw toError(error)
  }
}
