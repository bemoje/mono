import { alternativesOfGlob } from './alternativesOfGlob'

// a `!` before a `(` is part of the glob, as in `!(a)`
const NEGATED = /^!+(?!\()/

/**
 * Checks an include, and gives it back as it was written.
 *
 * @throws When the include is empty, and when it starts with a `!`, which has a meaning only in `--ignore`.
 */
export function includeOf(written: string): string {
  const alternatives = alternativesOfGlob(written)
  if (!alternatives.length) {
    throw new Error('An include is empty. Write a directory, such as . for the current one.')
  }
  const negated = alternatives.find((alternative) => {
    return NEGATED.test(alternative)
  })
  if (negated !== undefined) {
    throw new Error(
      `An include cannot start with !. To leave ${negated.replace(NEGATED, '')} out, write it in --ignore.`
    )
  }
  return written
}
