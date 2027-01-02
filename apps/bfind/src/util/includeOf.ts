import { alternativesOfGlob } from './alternativesOfGlob'

// One before `(` is of the glob itself, as in `!(a)`
const NEGATED = /^!+(?!\()/

/** An include as it is written. Throws for one with `!`, which is of `--ignore` alone. */
export function includeOf(written: string): string {
  const negated = alternativesOfGlob(written).find((alternative) => {
    return NEGATED.test(alternative)
  })
  if (negated !== undefined) {
    throw new Error(`An include has no !: write ${negated.replace(NEGATED, '')} in --ignore.`)
  }
  return written
}
