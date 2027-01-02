import { withGroupsMasked } from './withGroupsMasked'

/**
 * Cuts a glob at each `|` that separates two alternatives. A `|` inside parentheses does not, and neither does `[|]`,
 * which is the character itself.
 *
 * An empty piece is in the list too. A glob without such a `|` is one piece.
 */
export function cutAtBars(glob: string): string[] {
  const pieces: string[] = []
  let start = 0
  for (const { index } of withGroupsMasked(glob).matchAll(/\|/g)) {
    pieces.push(glob.slice(start, index))
    start = index + 1
  }
  return [...pieces, glob.slice(start)]
}
