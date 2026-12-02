import crypto from 'crypto'
import { deriveKey } from './internal/deriveKey'
import { encryptedFormat } from './internal/encryptedFormat'

/**
 * Decrypts what `encrypt` returned.
 *
 * It also decrypts what `encrypt` returned before it sealed its data: hex from the first character, the IV (32
 * characters) and then the data, AES-256-CBC. Of that format a wrong key is not always noticed: about one time in
 * 260 the result is a string of garbage and no error.
 *
 * @throws {Error} If the key is wrong or the data was changed, or if it is not something that `encrypt` returned.
 */
export function decrypt(privateKey: string, encrypted: string): string {
  const { prefix, saltBytes, ivBytes, tagBytes } = encryptedFormat
  if (!encrypted.startsWith(prefix)) {
    return decryptUnsealed(privateKey, encrypted)
  }
  const hex = encrypted.slice(prefix.length)
  if (!/^(?:[\da-f]{2})+$/i.test(hex) || hex.length < 2 * (saltBytes + ivBytes + tagBytes)) {
    throw new Error('Could not decrypt: this is not something that encrypt() returned')
  }
  const bytes = Buffer.from(hex, 'hex')
  const salt = bytes.subarray(0, saltBytes)
  const iv = bytes.subarray(saltBytes, saltBytes + ivBytes)
  const tag = bytes.subarray(saltBytes + ivBytes, saltBytes + ivBytes + tagBytes)
  const data = bytes.subarray(saltBytes + ivBytes + tagBytes)
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveKey(privateKey, salt), iv)
  decipher.setAuthTag(tag)
  try {
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  } catch (error) {
    throw new Error('Could not decrypt: the key is wrong, or the data was changed', { cause: error })
  }
}

/** The format before `gcm:`: AES-256-CBC, with one salt for every key. */
function decryptUnsealed(privateKey: string, encrypted: string): string {
  const iv = Buffer.from(encrypted.substring(0, 32), 'hex')
  const decipher = crypto.createDecipheriv('aes-256-cbc', deriveKey(privateKey, 'salt'), iv)
  return decipher.update(encrypted.substring(32), 'hex', 'utf8') + decipher.final('utf8')
}
