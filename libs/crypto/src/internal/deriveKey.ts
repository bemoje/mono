import crypto from 'crypto'

/**
 * The 256-bit key that `encrypt` and `decrypt` use for a private key: PBKDF2 with SHA-256 and 100k iterations, which
 * makes each guess at the private key cost that much work.
 */
export function deriveKey(privateKey: string, salt: string | Buffer): Buffer {
  return crypto.pbkdf2Sync(privateKey, salt, 100_000, 32, 'sha256')
}
