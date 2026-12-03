import type { TCryptoAlgorithm } from './types/TCryptoAlgorithm'
import { strHashToUint8Array } from './strHashToUint8Array'

/**
 * Hashes a string, read as UTF-8, with the Web Crypto API, into unsigned 32-bit integers: each four bytes of the hash
 * are one integer, in the byte order of the platform (little-endian on nearly all).
 *
 * @param string - The string to hash.
 * @param algorithm - `sha1`, `sha256`, `sha384` or `sha512`, or their Web Crypto names (`SHA-256` and so on).
 * @returns A promise of the integers.
 * @throws {Error} If the algorithm is not one of these. The promise is rejected with it.
 */
export async function strHashToUint32Array(
  string: string,
  algorithm: TCryptoAlgorithm = 'sha256'
): Promise<Uint32Array<ArrayBuffer>> {
  return new Uint32Array((await strHashToUint8Array(string, algorithm)).buffer)
}
