// A set of a bar or of a parenthesis is that character, and neither
const SET_OF_SEPARATING = /\[[|()]\]/g

// A pair of parentheses with none inside it
const INNERMOST_GROUP = /\([^()]*\)/g

/**
 * A glob with all that is in a pair of parentheses, and each set of a bar or of a parenthesis, as characters that no
 * path has. It is as long as the glob, so a place in the one is the same in the other.
 */
export function withGroupsMasked(glob: string): string {
  let [masked, before] = [glob.replaceAll(SET_OF_SEPARATING, maskOf), '']
  while (masked !== before) {
    ;[before, masked] = [masked, masked.replaceAll(INNERMOST_GROUP, maskOf)]
  }
  return masked
}

function maskOf(text: string): string {
  return '\0'.repeat(text.length)
}
