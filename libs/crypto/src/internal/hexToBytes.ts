/**
 * Reads hex, two digits for each byte, in lower or upper case.
 *
 * @returns The bytes, or `undefined` if the string is empty, has a character that is not a hex digit, or has an odd
 *   number of them.
 */
export function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | undefined {
  if (!/^(?:[\da-f]{2})+$/i.test(hex)) {
    return undefined
  }
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16)
  }
  return bytes
}
