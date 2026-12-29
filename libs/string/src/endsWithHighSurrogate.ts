/**
 * Whether the text ends in the first half of a surrogate pair, as a chunk that was cut inside a character does: hold
 * that half back until the next chunk.
 */
export function endsWithHighSurrogate(text: string): boolean {
  const FIRST_HIGH_SURROGATE = 0xd8_00
  const LAST_HIGH_SURROGATE = 0xdb_ff
  const lastCode = text.charCodeAt(text.length - 1)
  return lastCode >= FIRST_HIGH_SURROGATE && lastCode <= LAST_HIGH_SURROGATE
}
