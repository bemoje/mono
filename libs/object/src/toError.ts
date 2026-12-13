/**
 * The thrown value as an Error: an Error as it is, any other value wrapped, as the `cause` of an Error with its text
 * as the message ('Unknown error occurred.' for `null`, `undefined` and `''`).
 */
export function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error
  }
  const hasText = error !== null && error !== undefined && error !== ''
  return new Error(hasText ? String(error) : 'Unknown error occurred.', { cause: error })
}
