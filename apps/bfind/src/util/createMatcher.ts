import picomatch from 'picomatch'
import { splitNegation } from './splitNegation'

/**
 * Whether a string matches one of the regexes or globs, and none of those written with `!`, in any order. The globs
 * are made into one regex.
 */
export function createMatcher(
  regexes: readonly string[],
  globs: readonly string[],
  settings: { nocase: boolean }
): (text: string) => boolean {
  const matches = matcherOfAny(patterns(regexes), patterns(globs), settings)
  const excepts = matcherOfAny(
    patterns(regexes, { isNegated: true }),
    patterns(globs, { isNegated: true }),
    settings
  )
  return (text) => {
    return matches(text) && !excepts(text)
  }
}

// those written with `!`, or those without, each without it
function patterns(written: readonly string[], { isNegated = false }: { isNegated?: boolean } = {}): string[] {
  return written
    .map(splitNegation)
    .filter((split) => {
      return split.isNegated === isNegated
    })
    .map(({ pattern }) => {
      return pattern
    })
}

function matcherOfAny(
  regexes: readonly string[],
  globs: readonly string[],
  { nocase }: { nocase: boolean }
): (text: string) => boolean {
  const flags = nocase ? 'i' : ''
  const expressions = regexes.map((regex) => {
    return new RegExp(regex, flags)
  })
  if (globs.length) {
    const sources = globs.map((glob) => {
      return picomatch.makeRe(glob, { dot: true, nocase }).source
    })
    expressions.push(
      new RegExp(
        sources
          .map((source) => {
            return `(?:${source})`
          })
          .join('|'),
        flags
      )
    )
  }
  return (text) => {
    return expressions.some((expression) => {
      return expression.test(text)
    })
  }
}
