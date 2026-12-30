/**
 * The format of an encrypted string: the prefix, then in hex the salt, the IV, the authentication tag and the
 * encrypted data, with these numbers of bytes for the first three. The prefix is not hex, so it tells this format
 * from the one before it, which was hex from its first character.
 */
export const encryptedFormat = { prefix: 'gcm:', saltBytes: 16, ivBytes: 12, tagBytes: 16 } as const
