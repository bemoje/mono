/** Why a request to the server failed, as the site says it. */
import { ApiError } from './ApiError'
import { REQUEST_TIMEOUT_MS } from './siteApi'

const SECOND_MS = 1000

/** That no answer came within `REQUEST_TIMEOUT_MS`, as a sentence ends. */
export const NO_ANSWER_WORDS = `the server gave no answer in ${REQUEST_TIMEOUT_MS / SECOND_MS} s`

/** Whether a request was given up because no answer came within `REQUEST_TIMEOUT_MS`. */
export function isRequestTimeout(thrown: unknown): boolean {
  return thrown instanceof DOMException && thrown.name === 'TimeoutError'
}

/** Whether a request failed as a request does: refused, given up, or the server not reached (`fetch`'s TypeError). */
export function isRequestFailure(thrown: unknown): boolean {
  return thrown instanceof ApiError || thrown instanceof TypeError || thrown instanceof DOMException
}

/** Why a request failed, as a sentence ends: the server's reason, no answer in time, or no answer at all. */
export function failureWords(thrown: unknown): string {
  if (thrown instanceof ApiError) {
    return thrown.message
  }
  return isRequestTimeout(thrown) ? NO_ANSWER_WORDS : 'the server does not answer'
}
