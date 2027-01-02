import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'
import { hasWildcard } from './hasWildcard'
import { isAbsoluteGlob } from './isAbsoluteGlob'
import { matcherOfExpression } from './matcherOfExpression'
import picomatch from 'picomatch'
import upath from 'upath'

const TRAILING_SLASHES = /\/+$/

// Parentheses without a `|`, as in `Program Files (x86)`. The library would
// take them for a group, and match a path without them
const PLAIN_PARENTHESES = /(?<![!@+*?[])\(((?:\[[()]\]|[^()|])*)\)/g

/** A glob as it is read: its slashes say what it is of. */
export type ReadGlob = {
  /** written with a trailing `/`: of directories only */
  isOfDirectory: boolean
  /** of a whole path, not of a name or of a path below any directory */
  isAbsolute: boolean
  /** of a name at any depth */
  isName: boolean
  /** the one name or path that it says, without a trailing `/`: nothing for one with wildcards */
  exact?: string
  /** what `isOf` tests the name or the path by */
  expression: RegExp
  /** whether it is of the path, or of its name. The path has forward slashes */
  isOf: (fspath: string) => boolean
}

/**
 * Reads a glob by its slashes. Without one, but a trailing one, it is of a name at any depth. With one inside, it is
 * of a path found below any directory, and an absolute one is of the whole path. A backslash is a slash, and one
 * without wildcards is that name or path exactly. A `!` that negates it is no part of it: split it off first.
 */
export function readGlob(pattern: string, { nocase = false }: { nocase?: boolean } = {}): ReadGlob {
  const slashed = upath.toUnix(pattern)
  const trimmed = slashed.replace(TRAILING_SLASHES, '')
  // a drive alone, as `C:/`, is absolute by its slash
  const isAbsolute = slashed.startsWith('/') || isAbsoluteGlob(slashed)
  const isName = !isAbsolute && !trimmed.includes('/')
  const expression = expressionOf(trimmed, { isBelowAny: !isName && !isAbsolute, nocase })
  return {
    isOfDirectory: trimmed !== slashed,
    isAbsolute,
    isName,
    exact: hasWildcard(trimmed) ? undefined : trimmed,
    expression,
    isOf: matcherOfExpression(expression, { isName }),
  }
}

function expressionOf(pattern: string, { isBelowAny, nocase }: { isBelowAny: boolean; nocase: boolean }): RegExp {
  if (hasWildcard(pattern)) {
    const glob = pattern.replaceAll(PLAIN_PARENTHESES, '[(]$1[)]')
    // without the last setting, the library takes the `!` of a set such as
    // `[!a]` for one of its characters
    return picomatch.makeRe(isBelowAny ? `**/${glob}` : glob, { dot: true, nocase, nonegate: true, posix: true })
  }
  const start = isBelowAny ? '(?:^|/)' : '^'
  return new RegExp(`${start}${escapeRegExp(pattern)}$`, nocase ? 'i' : '')
}
