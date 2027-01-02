// in a set, a bar or a parenthesis is only a character
const SET_OF_SEPARATING = /\[[|()]\]/g

// this matches a pair of parentheses without another pair inside it
const INNERMOST_GROUP = /\([^()]*\)/g

/**
 * Replaces each group in parentheses, and each set such as `[|]`, with characters that no path has. Use it to find the
 * bars and the parentheses that are in no group.
 *
 * The result is as long as the glob, so a position in the result is the same position in the glob.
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
