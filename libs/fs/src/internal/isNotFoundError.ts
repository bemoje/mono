import { hasErrorCode } from './hasErrorCode'

/**
 * Whether what was thrown says that a file or directory is not there. Any thrown value is safe to give.
 */
export function isNotFoundError(error: unknown): boolean {
  return hasErrorCode(error, ['ENOENT'])
}
