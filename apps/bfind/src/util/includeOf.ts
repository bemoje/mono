import { alternativesOfGlob } from './alternativesOfGlob'

// One before `(` is of the glob itself, as in `!(a)`
const NEGATED = /^!+(?!\()/

/** An include as it is written. Throws for one with `!`, which is of `--ignore` alone, and for one that is empty. */
export function includeOf(written: string): string {
  const alternatives = alternativesOfGlob(written)
  if (!alternatives.length) {
    throw new Error('An include is empty: write a directory, as . for the current one.')
  }
  const negated = alternatives.find((alternative) => {
    return NEGATED.test(alternative)
  })
  if (negated !== undefined) {
    throw new Error(`An include has no !: write ${negated.replace(NEGATED, '')} in --ignore.`)
  }
  return written
}
