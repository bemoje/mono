import { deriveKey } from './internal/deriveKey'
import { encryptedFormat } from './internal/encryptedFormat'
import { hexToBytes } from './internal/hexToBytes'

const NOT_ENCRYPTED = 'Could not decrypt: this is not something that encrypt() returned'

/**
 * Decrypts what `encrypt` returned. Built on the Web Crypto API, so it runs in node and in a browser.
 *
 * It also decrypts what `encrypt` returned before it sealed its data: hex from the first character, the IV (32
 * characters) and then the data, AES-256-CBC. Of that format a wrong key is not always noticed: now and then the
 * result is a string of garbage and no error.
 *
 * @returns A promise of the string that was encrypted.
 * @throws {Error} If the key is wrong or the data was changed, or if it is not something that `encrypt` returned. The
 *   promise is rejected with it.
 */
export async function decrypt(privateKey: string, encrypted: string): Promise<string> {
  const { prefix, saltBytes, ivBytes, tagBytes } = encryptedFormat
  if (!encrypted.startsWith(prefix)) {
    return await decryptUnsealed(privateKey, encrypted)
  }
  const bytes = hexToBytes(encrypted.slice(prefix.length))
  if (!bytes || bytes.length < saltBytes + ivBytes + tagBytes) {
    throw new Error(NOT_ENCRYPTED)
  }
  const salt = bytes.subarray(0, saltBytes)
  const iv = bytes.subarray(saltBytes, saltBytes + ivBytes)
  const tag = bytes.subarray(saltBytes + ivBytes, saltBytes + ivBytes + tagBytes)
  const data = bytes.subarray(saltBytes + ivBytes + tagBytes)
  // Web Crypto takes the tag after the data, and what encrypt returns has it before
  const sealed = new Uint8Array(data.length + tagBytes)
  sealed.set(data)
  sealed.set(tag, data.length)
  const key = await deriveKey(privateKey, salt, 'AES-GCM')
  return await decryptToText({ name: 'AES-GCM', iv, tagLength: tagBytes * 8 }, key, sealed)
}

/** The format before `gcm:`: AES-256-CBC, with one salt for every key. */
async function decryptUnsealed(privateKey: string, encrypted: string): Promise<string> {
  const bytes = hexToBytes(encrypted)
  // An IV of 16 bytes, and then the data in whole blocks of 16 bytes, at least one
  if (!bytes || bytes.length < 32 || bytes.length % 16 !== 0) {
    throw new Error(NOT_ENCRYPTED)
  }
  const key = await deriveKey(privateKey, new TextEncoder().encode('salt'), 'AES-CBC')
  return await decryptToText({ name: 'AES-CBC', iv: bytes.subarray(0, 16) }, key, bytes.subarray(16))
}

/**
 * Decrypts the data and reads it as UTF-8. What `encrypt` encrypted is always valid UTF-8, so data that is not was
 * decrypted with a wrong key.
 */
async function decryptToText(
  algorithm: AesGcmParams | AesCbcParams,
  key: CryptoKey,
  data: Uint8Array<ArrayBuffer>
): Promise<string> {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await crypto.subtle.decrypt(algorithm, key, data))
  } catch (error) {
    throw new Error('Could not decrypt: the key is wrong, or the data was changed', { cause: error })
  }
}
