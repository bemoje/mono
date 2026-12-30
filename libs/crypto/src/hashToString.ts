import type { TCryptoAlgorithm } from './types/TCryptoAlgorithm'
import { bytesToHex } from './internal/bytesToHex'
import { hashToUint8Array } from './hashToUint8Array'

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
 * @returns A promise of the hash, written as node writes a Buffer in that encoding.
 * @throws If the algorithm or the encoding is not a known one. The promise is rejected with it.
 */
export async function hashToString(
  string: string,
  algorithm: TCryptoAlgorithm = 'sha256',
  /** `'base64url'` has no padding; `'latin1'` and `'binary'` are one character for each byte. */
  encoding: 'hex' | 'base64' | 'base64url' | 'latin1' | 'binary' = 'base64'
): Promise<string> {
  const encode = ENCODERS.get(encoding)
  if (encode === undefined) {
    throw new Error(
      `Cannot write a hash in ${encoding}: the encodings are hex, base64, base64url, latin1 and binary`
    )
  }
  return encode(await hashToUint8Array(string, algorithm))
}

// One character for each byte, of the same code. A hash is at most 64 bytes,
// so they fit as arguments.
function latin1(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes)
}
