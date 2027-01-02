import { isConfigFailure } from './isConfigFailure'
import { toError } from '@bemoje/fn/toError'

/** Passes an error of the config, such as a file that is not JSON, and throws any other error, which is a bug. */
export function assertConfigFailure(error: unknown): asserts error is Error {
  const failure = toError(error)
  if (!isConfigFailure(failure)) {
    throw failure
  }
}
