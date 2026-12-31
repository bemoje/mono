/** Whether what was thrown is a failure of a call of the system, as of a file or a process, and not of a bug. */
export function isSystemError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'syscall' in error
}
