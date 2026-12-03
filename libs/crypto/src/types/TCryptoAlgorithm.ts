/**
 * A hash algorithm that the `strHash*` functions take: the ones the Web Crypto API has, by the name node's crypto
 * module gives them or by their Web Crypto name.
 */
export type TCryptoAlgorithm =
  'sha1' | 'sha256' | 'sha384' | 'sha512' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
