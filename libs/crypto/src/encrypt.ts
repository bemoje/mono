import { bytesToHex } from './internal/bytesToHex'
import { deriveKey } from './internal/deriveKey'
import { encryptedFormat } from './internal/encryptedFormat'

/**
 * Encrypts a string with AES-256-GCM, which also seals it: `decrypt` throws for a wrong key and for data that was
 * changed. The key is derived from `privateKey` with PBKDF2 (100k iterations) and a salt of its own for each call.
 * Built on the Web Crypto API, so it runs in node and in a browser.
 *
 * @returns A promise of `gcm:` and then, in hex, the salt (32 characters), the IV (24), the authentication tag (32)
 *   and the encrypted data.
 */
export async function encrypt(privateKey: string, data: string): Promise<string> {
  const { prefix, saltBytes, ivBytes, tagBytes } = encryptedFormat
  const salt = crypto.getRandomValues(new Uint8Array(saltBytes))
  const iv = crypto.getRandomValues(new Uint8Array(ivBytes))
  const key = await deriveKey(privateKey, salt, 'AES-GCM')
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, tagLength: tagBytes * 8 },
      key,
      new TextEncoder().encode(data)
    )
  )
  // Web Crypto puts the tag after the data, and what encrypt returns has it before
  const tagStart = sealed.length - tagBytes
  return (
    prefix +
    bytesToHex(salt) +
    bytesToHex(iv) +
    bytesToHex(sealed.subarray(tagStart)) +
    bytesToHex(sealed.subarray(0, tagStart))
  )
}
