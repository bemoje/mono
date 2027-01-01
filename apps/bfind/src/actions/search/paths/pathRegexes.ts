import type { SearchOptions } from '../SearchOptions'
import { toError } from '@bemoje/fn/toError'

// Before a regex: an odd number of them leaves out what it matches
const NEGATIONS = /^!+/

/** The regexes of the path of a search: a path found matches every one wanted, and none ignored. */
export type PathRegexes = { wanted: RegExp[]; ignored: RegExp[] }

/**
 * The regexes of the path that a search asks for: one that starts with `!` is ignored, and `\!` is a `!`. Throws for
 * one that is none: check them first.
 */
export function pathRegexesOf({ regex = [], caseInsensitive }: SearchOptions): PathRegexes {
  const regexes: PathRegexes = { wanted: [], ignored: [] }
  for (const written of regex) {
    const pattern = written.replace(NEGATIONS, '')
    const isNegated = (written.length - pattern.length) % 2 === 1
    regexes[isNegated ? 'ignored' : 'wanted'].push(new RegExp(pattern, caseInsensitive ? 'i' : ''))
  }
  return regexes
}

/** What is wrong with the first regex of the path that is none, as the engine says it. */
export function pathRegexProblem(options: SearchOptions): string | undefined {
  try {
    pathRegexesOf(options)
    return undefined
  } catch (error) {
    return String(toError(error))
  }
}

/** Throws for regexes of the path of which one is none, and says what the engine says of it. */
export function assertPathRegexes(regex: string[]): void {
  pathRegexesOf({ regex })
}
