import picomatch from 'picomatch'

/**
 * Whether the glob library takes the `|` in a glob for the character itself. It does for `a|*.b`. For `*.a|b`, it takes
 * the `|` for a separator of alternatives.
 *
 * Use it only to rewrite an ignore glob from an earlier version, in which the library got the whole glob.
 */
export function isBarReadAsText(glob: string): boolean {
  return picomatch.makeRe(glob, { dot: true }).source.includes('\\|')
}
