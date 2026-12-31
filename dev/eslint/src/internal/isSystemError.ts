/** Whether what was thrown is a failure of a call of the file system: the file is gone, locked, or no path at all. */
export function isSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'syscall' in error
}
