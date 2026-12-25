/** Codes of a file system call that come from a bug, a closed or wrong descriptor or argument, not from the file. */
const CODES_OF_A_BUG: ReadonlySet<unknown> = new Set(['EBADF', 'EINVAL', 'EFAULT'])

/** An error of a call of the file system about the file, as ENOENT or EBUSY; not a bug of the caller, as EBADF. */
export function isFileSystemError(error: unknown): error is NodeJS.ErrnoException {
  return (
    error instanceof Error && 'syscall' in error && !CODES_OF_A_BUG.has('code' in error ? error.code : undefined)
  )
}
