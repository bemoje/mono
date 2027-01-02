import picomatch from 'picomatch'

/**
 * Whether the library reads the `|` of a whole glob as the character, as of `a|*.b`, and not as either, as of `*.a|b`.
 * It was handed the whole of an ignore glob before.
 */
export function isBarReadAsText(glob: string): boolean {
  return picomatch.makeRe(glob, { dot: true }).source.includes('\\|')
}
