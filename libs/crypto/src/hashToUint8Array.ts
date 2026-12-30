import type { TCryptoAlgorithm } from './types/TCryptoAlgorithm'

const WEB_CRYPTO_NAMES = new Map<string, string>([
  ['sha1', 'SHA-1'],
  ['sha256', 'SHA-256'],
  ['sha384', 'SHA-384'],
  ['sha512', 'SHA-512'],
  ['SHA-1', 'SHA-1'],
  ['SHA-256', 'SHA-256'],
  ['SHA-384', 'SHA-384'],
  ['SHA-512', 'SHA-512'],
])

/**
 * Hashes a string, read as UTF-8, into its bytes with the Web Crypto API.
 *
 * @returns A promise of the bytes of the hash.
 * @throws If the algorithm is not a known one. The promise is rejected with it.
 */
export async function hashToUint8Array(
  string: string,
  algorithm: TCryptoAlgorithm = 'sha256'
): Promise<Uint8Array<ArrayBuffer>> {
  const name = WEB_CRYPTO_NAMES.get(algorithm)
  if (name === undefined) {
    throw new Error(
      `Cannot hash with ${algorithm}: the algorithms are sha1, sha256, sha384 and sha512 (or SHA-1, SHA-256, SHA-384 and SHA-512)`
    )
  }
  return new Uint8Array(await crypto.subtle.digest(name, new TextEncoder().encode(string)))
}
