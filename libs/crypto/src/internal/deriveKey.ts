/**
 * The 256-bit key that `encrypt` and `decrypt` use for a private key: PBKDF2 with SHA-256 and 100k iterations, which
 * makes each guess at the private key cost that much work. The private key is read as UTF-8.
 *
 * @param cipher - What the key is for: AES-GCM, or AES-CBC for what `encrypt` returned before it sealed its data.
 */
export async function deriveKey(
  privateKey: string,
  salt: Uint8Array<ArrayBuffer>,
  cipher: 'AES-GCM' | 'AES-CBC'
): Promise<CryptoKey> {
  const password = await crypto.subtle.importKey('raw', new TextEncoder().encode(privateKey), 'PBKDF2', false, [
    'deriveKey',
  ])
  return await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
    password,
    { name: cipher, length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}
