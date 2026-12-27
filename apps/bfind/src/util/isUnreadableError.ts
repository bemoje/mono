/**
 * The codes of the errors for what is there and cannot be read: no right to it, in use by another process, or on a
 * drive or share that cannot be reached (`UNKNOWN` on Windows).
 */
const UNREADABLE_CODES: ReadonlySet<unknown> = new Set([
  'EACCES',
  'EPERM',
  'EBUSY',
  'UNKNOWN',
  'ENOTCONN',
  'ESTALE',
  'EHOSTDOWN',
])

/** Whether an error of the file system says that what is at the path cannot be read. */
export function isUnreadableError(error: Error): boolean {
  return UNREADABLE_CODES.has((error as NodeJS.ErrnoException).code)
}
