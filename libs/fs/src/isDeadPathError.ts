import { hasErrorCode } from './internal/hasErrorCode'

/**
 * Whether what was thrown says that a path leads nowhere: nothing is there, or its links loop or it is too long to
 * follow. Any thrown value is safe to give.
 */
export function isDeadPathError(error: unknown): boolean {
  return hasErrorCode(error, ['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG'])
}
