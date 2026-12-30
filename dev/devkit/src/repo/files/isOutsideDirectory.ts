// The directory itself or above it, or from a root or a drive. Windows
// normalises a drive that stands behind a step to one with `./` in front.
const OUTSIDE_DIRECTORY = /^(\.\.?(\/|$)|\/|[a-z]:)/i

/** Whether a normalised path, read from a directory, is no path to something inside that directory. */
export function isOutsideDirectory(path: string): boolean {
  return OUTSIDE_DIRECTORY.test(path)
}
