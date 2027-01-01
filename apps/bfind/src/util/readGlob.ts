import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'
import { hasWildcard } from './hasWildcard'
import { isAbsoluteGlob } from './isAbsoluteGlob'
import picomatch from 'picomatch'
import { splitNegation } from './splitNegation'
import upath from 'upath'

const TRAILING_SLASHES = /\/+$/

/** A glob as it is read: its slashes say what it is of. */
export type ReadGlob = {
  /** written with `!`: what it is of is taken out again */
  isNegated: boolean
  /** written with a trailing `/`: of directories only */
  isOfDirectory: boolean
  /** of a whole path, not of a name or of a path below any directory */
  isAbsolute: boolean
  /** whether it is of the path, or of its name. The path has forward slashes */
  isOf: (fspath: string) => boolean
}

/**
 * Reads a glob by its slashes. Without one, but a trailing one, it is of a name at any depth. With one inside, it is
 * of a path found below any directory, and an absolute one is of the whole path. A backslash is a slash, and one
 * without wildcards is that name or path exactly.
 */
export function readGlob(written: string, { nocase = false }: { nocase?: boolean } = {}): ReadGlob {
  const { pattern, isNegated } = splitNegation(written)
  const slashed = upath.toUnix(pattern)
  const trimmed = slashed.replace(TRAILING_SLASHES, '')
  // a drive alone, as `C:/`, is absolute by its slash
  const isAbsolute = slashed.startsWith('/') || isAbsoluteGlob(slashed)
  const isName = !isAbsolute && !trimmed.includes('/')
  const expression = expressionOf(trimmed, { isBelowAny: !isName && !isAbsolute, nocase })
  return {
    isNegated,
    isOfDirectory: trimmed !== slashed,
    isAbsolute,
    isOf: (fspath) => {
      // a root ends in a slash, and has no name
      if (isName) {
        return expression.test(fspath.slice(fspath.lastIndexOf('/') + 1))
      }
      return expression.test(fspath.endsWith('/') ? fspath.slice(0, -1) : fspath)
    },
  }
}

function expressionOf(pattern: string, { isBelowAny, nocase }: { isBelowAny: boolean; nocase: boolean }): RegExp {
  if (hasWildcard(pattern)) {
    return picomatch.makeRe(isBelowAny ? `**/${pattern}` : pattern, { dot: true, nocase })
  }
  const start = isBelowAny ? '(?:^|/)' : '^'
  return new RegExp(`${start}${escapeRegExp(pattern)}$`, nocase ? 'i' : '')
}
