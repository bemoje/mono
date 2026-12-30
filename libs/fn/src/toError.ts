const UNKNOWN = 'Unknown error occurred.'

/**
 * The thrown value as an Error: an Error as it is, also of another realm where the runtime has `Error.isError`, any
 * other value wrapped, as the cause of an Error with its text as the message ('Unknown error occurred.' for `null`,
 * `undefined`, `''` and a value that cannot be made text). Never throws.
 */
export function toError(error: unknown): Error {
  return isError(error) ? error : new Error(messageOf(error), { cause: error })
}

// Whether the value is an Error, also of another realm (an iframe, the vm
// module) where the runtime has `Error.isError`. Safari and Bun have not: there
// an Error of another realm is wrapped.
function isError(value: unknown): value is Error {
  if (typeof Error.isError === 'function') {
    return Error.isError(value)
  }
  try {
    return value instanceof Error
  } catch {
    // A revoked Proxy
    return false
  }
}

// The text of the value, or the generic text where it has none or making it
// text throws.
function messageOf(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return UNKNOWN
  }
  try {
    return String(value)
  } catch {
    return UNKNOWN
  }
}
