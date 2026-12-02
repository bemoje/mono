import crypto from 'crypto'
import { deriveKey } from './internal/deriveKey'
import { encryptedFormat } from './internal/encryptedFormat'

/**
 * Encrypts a string with AES-256-GCM, which also seals it: `decrypt` throws for a wrong key and for data that was
 * changed. The key is derived from `privateKey` with PBKDF2 (100k iterations) and a salt of its own for each call.
 *
 * @returns `gcm:` and then, in hex, the salt (32 characters), the IV (24), the authentication tag (32) and the
 *   encrypted data.
 */
export function encrypt(privateKey: string, data: string): string {
  const salt = crypto.randomBytes(encryptedFormat.saltBytes)
  const iv = crypto.randomBytes(encryptedFormat.ivBytes)
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(privateKey, salt), iv)
  const encrypted = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()])
  return encryptedFormat.prefix + Buffer.concat([salt, iv, cipher.getAuthTag(), encrypted]).toString('hex')
}
