import { toError } from '@bemoje/fn/toError'

/** What the call gives, or nothing where the file system fails it, for whatever reason. Any other error is thrown. */
export function ifReadable<T>(call: () => T): T | undefined {
  try {
    return call()
  } catch (error) {
    const failure = toError(error)
    if (!('syscall' in failure)) {
      throw failure
    }
    return undefined
  }
}
