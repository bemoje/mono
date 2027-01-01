import { isConfigFailure } from './isConfigFailure'
import { toError } from '@bemoje/fn/toError'

/** Throws what is no failure of the config, which is a bug. */
export function assertConfigFailure(error: unknown): asserts error is Error {
  const failure = toError(error)
  if (!isConfigFailure(failure)) {
    throw failure
  }
}
