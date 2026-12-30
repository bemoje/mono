/**
 * Check if a file extension is valid.
 *
 * Invalid:
 * - empty string
 * - single dot: "."
 * - illegal characters: <>"|?*:
 */
export function isExtValid(ext: string): boolean {
  return !!ext && ext !== '.' && !/["*:<>?|]/.test(ext)
}
