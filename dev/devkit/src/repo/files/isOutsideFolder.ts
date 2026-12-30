// The folder itself or above it, or from a root or a drive. Windows normalises
// a drive that stands behind a step to one with `./` in front.
const OUTSIDE_FOLDER = /^(\.\.?(\/|$)|\/|[a-z]:)/i

/** Whether a normalised path, read from a folder, is no path to something inside that folder. */
export function isOutsideFolder(path: string): boolean {
  return OUTSIDE_FOLDER.test(path)
}
