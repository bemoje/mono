import type { SearchOptions } from '../SearchOptions'
import { splitNegation } from '../../../util/splitNegation'
import upath from 'upath'

/** The literals of a search: a path found has every one wanted, and none ignored. */
export type PathLiterals = { wanted: string[]; ignored: string[] }

/** The literals that a search asks for: one that starts with `!` is ignored. A backslash is a slash. */
export function pathLiteralsOf({ literal = [] }: SearchOptions): PathLiterals {
  const sided = literal
    .map(splitNegation)
    .map(({ pattern, isNegated }) => {
      return { text: upath.toUnix(pattern), isNegated }
    })
    .filter(({ text }) => {
      return text
    })
  const textsOf = (isNegated: boolean) => {
    return sided
      .filter((written) => {
        return written.isNegated === isNegated
      })
      .map(({ text }) => {
        return text
      })
  }
  return { wanted: textsOf(false), ignored: textsOf(true) }
}
