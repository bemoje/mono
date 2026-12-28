import { toError } from '@bemoje/object/toError'

/**
 * Executes an async function and returns its result, or an Error instance if thrown.
 */
export async function tryCatchAsync<T>(fn: () => Promise<T>): Promise<T | Error> {
  try {
    return await fn()
  } catch (error) {
    return toError(error)
  }
}
