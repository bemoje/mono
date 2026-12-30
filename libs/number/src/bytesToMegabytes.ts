/**
 * Converts a given number of bytes into megabytes.
 */
export function bytesToMegabytes(bytes: number): number {
  return bytes / (1024 * 1024)
}
