import type { TCryptoAlgorithm } from './types/TCryptoAlgorithm'
import { hashToUint8Array } from './hashToUint8Array'

/**
 * Hashes a string, read as UTF-8, with the Web Crypto API, into unsigned 32-bit integers: each four bytes of the hash
 * are one integer, in the byte order of the platform (little-endian on nearly all).
 *
 * @returns A promise of the integers.
 * @throws If the algorithm is not a known one. The promise is rejected with it.
 */
export async function hashToUint32Array(
  string: string,
  algorithm: TCryptoAlgorithm = 'sha256'
): Promise<Uint32Array<ArrayBuffer>> {
  return new Uint32Array((await hashToUint8Array(string, algorithm)).buffer)
}
