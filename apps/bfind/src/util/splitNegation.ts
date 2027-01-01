// An odd number of `!` at the start negates a pattern. One before `(` is of the
// pattern itself
const NEGATIONS = /^!+(?!\()/

/** A glob or a regex as it is written, without the `!` that negate it. */
export function splitNegation(written: string): { pattern: string; isNegated: boolean } {
  const negations = NEGATIONS.exec(written)?.[0].length ?? 0
  return { pattern: written.slice(negations), isNegated: negations % 2 === 1 }
}
