import { withGroupsMasked } from './withGroupsMasked'

/**
 * Cuts a glob at each `|` outside parentheses, which `[|]` is not: it is the character. Every piece is kept, also an
 * empty one, and a glob without one is the only piece.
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
