/**
 * Whether what was thrown has one of the codes, as an error of the file system has. Any thrown value is safe to give.
 */
export function hasErrorCode(error: unknown, codes: readonly unknown[]): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && codes.includes(error.code)
}
