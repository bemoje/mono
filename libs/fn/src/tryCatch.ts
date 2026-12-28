import { toError } from '@bemoje/object/toError'

/**
 * Executes a function and returns its result, or an Error instance if thrown.
 */
export function tryCatch<T>(fn: () => T): T | Error {
  try {
    return fn()
  } catch (error) {
    return toError(error)
  }
}
