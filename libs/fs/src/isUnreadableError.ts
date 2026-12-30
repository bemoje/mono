import { hasErrorCode } from './internal/hasErrorCode'

/**
 * Whether what was thrown says that what is at a path cannot be read: there is no right to it, it is in use, or its
 * drive or share cannot be reached (`'UNKNOWN'` on Windows). Any thrown value is safe to give.
 */
export function isUnreadableError(error: unknown): boolean {
  return hasErrorCode(error, ['EACCES', 'EPERM', 'EBUSY', 'UNKNOWN', 'ENOTCONN', 'ESTALE', 'EHOSTDOWN'])
}
