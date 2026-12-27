/** The codes of the errors for a path where nothing is: it is gone, or its links loop or are too long to follow. */
const NOT_THERE_CODES: ReadonlySet<unknown> = new Set(['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG'])

/** Whether an error of the file system says that nothing is at the path. */
export function isNotThereError(error: Error): boolean {
  return NOT_THERE_CODES.has((error as NodeJS.ErrnoException).code)
}
