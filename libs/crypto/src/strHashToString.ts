import type { TCryptoAlgorithm } from './types/TCryptoAlgorithm'
import { bytesToHex } from './internal/bytesToHex'
import { strHashToUint8Array } from './strHashToUint8Array'

const ENCODERS = new Map<string, (bytes: Uint8Array) => string>([
  ['hex', bytesToHex],
  [
    'base64',
    (bytes) => {
      return btoa(latin1(bytes))
    },
  ],
  [
    'base64url',
    (bytes) => {
      return btoa(latin1(bytes)).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_')
    },
  ],
  ['latin1', latin1],
  ['binary', latin1],
])

/**
 * Hashes a string, read as UTF-8, with the Web Crypto API, and writes the hash as a string.
 *
 * @param string - The string to hash.
 * @param algorithm - `sha1`, `sha256`, `sha384` or `sha512`, or their Web Crypto names (`SHA-256` and so on).
 * @param encoding - `hex`, `base64`, `base64url` (no padding), or `latin1` and `binary` (one character for each byte).
 * @returns A promise of the hash, written as node's `Buffer.toString(encoding)` writes it.
 * @throws {Error} If the algorithm or the encoding is not one of these. The promise is rejected with it.
 */
export async function strHashToString(
  string: string,
  algorithm: TCryptoAlgorithm = 'sha256',
  encoding: 'hex' | 'base64' | 'base64url' | 'latin1' | 'binary' = 'base64'
): Promise<string> {
  const encode = ENCODERS.get(encoding)
  if (encode === undefined) {
    throw new Error(
      `Cannot write a hash in ${encoding}: the encodings are hex, base64, base64url, latin1 and binary`
    )
  }
  return encode(await strHashToUint8Array(string, algorithm))
}

/** One character for each byte, of the same code. A hash is at most 64 bytes, so they fit as arguments. */
function latin1(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes)
}
