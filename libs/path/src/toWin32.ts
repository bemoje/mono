/**
 * Ensures win32 backslashes are used instead of forward slashes.
 */
export function toWin32(p: string): string {
  return p.replaceAll('/', '\\')
}
