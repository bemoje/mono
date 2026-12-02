/**
 * Hashes a string using the DJB2 algorithm, returning a numeric hash value: an unsigned 32-bit integer.
 */
export function strHashToStringDJB2(string: string): number {
  let hash = 5381
  for (let i = 0; i < string.length; i++) {
    // hash * 33 + code, kept within 32 bits
    hash = ((hash << 5) + hash + string.charCodeAt(i)) >>> 0
  }
  return hash
}
