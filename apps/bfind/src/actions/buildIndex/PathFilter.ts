import type { IndexBuild } from './IndexBuild'
import type { ReadGlob } from '../../util/readGlob'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { isWindows } from '@bemoje/os/isWindows'
import { matcherOfExpression } from '../../util/matcherOfExpression'
import { readGlob } from '../../util/readGlob'
import { splitNegation } from '../../util/splitNegation'

type Found = { fspath: string; isDirectory: boolean }

// A glob of `--ignore` or a regex of `--ignore-regex`
type Rule = {
  // as it is told of
  said: string
  isNegated: boolean
  // none of a regex
  glob?: ReadGlob
  isOf: (found: Found) => boolean
}

/**
 * Whether a directory or a file is to be indexed, by what is ignored, and logs what is.
 * What it answers about a directory and about a file can be passed on by itself, as to the filter of an array.
 */
export class PathFilter {
  private readonly settings: IndexBuild['settings']
  private readonly log: (line: string) => void
  private readonly ignoring: Rule[]
  private readonly takingOut: Rule[]
  private readonly isOfIgnoring: (found: Found) => boolean

  constructor(settings: IndexBuild['settings'], log: (line: string) => void) {
    this.settings = settings
    this.log = log
    const rules = rulesOf(settings)
    this.ignoring = rules.filter((rule) => {
      return !rule.isNegated
    })
    this.takingOut = rules.filter((rule) => {
      return rule.isNegated
    })
    this.isOfIgnoring = matcherOfAnyRule(this.ignoring)
  }

  /** Whether a directory is to be indexed. */
  readonly dir = (dirpath: string): boolean => {
    return !this.isIgnored({ fspath: dirpath, isDirectory: true })
  }

  /** Whether a file is to be indexed. */
  readonly file = (filepath: string): boolean => {
    return !this.isIgnored({ fspath: filepath, isDirectory: false })
  }

  private isIgnored(found: Found): boolean {
    const isOfFound = (rule: Rule) => {
      return rule.isOf(found)
    }
    if (!this.isOfIgnoring(found) || this.takingOut.some(isOfFound)) {
      return false
    }
    if (this.settings.printScanIgnored) {
      // each rule by itself, to name the one: there is one
      const rule = this.ignoring.find(isOfFound)!
      this.log(`Ignored by ${rule.said}: ${found.fspath}`)
    }
    return true
  }
}

// Whether any of the rules is of what is found, without a test of each glob
function matcherOfAnyRule(rules: readonly Rule[]): (found: Found) => boolean {
  const globs = rules.flatMap(({ glob }) => {
    return glob ?? []
  })
  const regexes = rules.filter(({ glob }) => {
    return !glob
  })
  const isOfDirectory = matcherOfAnyGlob(globs)
  const isOfFile = matcherOfAnyGlob(
    globs.filter((glob) => {
      return !glob.isOfDirectory
    })
  )
  return (found) => {
    const isOfGlob = found.isDirectory ? isOfDirectory : isOfFile
    return (
      isOfGlob(found.fspath) ||
      regexes.some((rule) => {
        return rule.isOf(found)
      })
    )
  }
}

// One expression of the globs of names and one of those of paths, which match
// what any of them does
function matcherOfAnyGlob(globs: readonly ReadGlob[]): (fspath: string) => boolean {
  // their own flags do not say the case: one that cannot be read has none
  const flags = isWindows() ? 'i' : ''
  const matchers = [true, false].flatMap((isName) => {
    const sources = globs
      .filter((glob) => {
        return glob.isName === isName
      })
      .map(({ expression }) => {
        return `(?:${expression.source})`
      })
    return sources.length ? [matcherOfExpression(new RegExp(sources.join('|'), flags), { isName })] : []
  })
  return (fspath) => {
    return matchers.some((isOf) => {
      return isOf(fspath)
    })
  }
}

function rulesOf({ ignore, ignoreRegex }: IndexBuild['settings']): Rule[] {
  // as the platform names its files
  const nocase = !!isWindows()
  const ofGlobs = ignore.flatMap((written) => {
    const { pattern, isNegated } = splitNegation(written)
    return alternativesOfGlob(pattern).map((alternative): Rule => {
      const glob = readGlob(alternative, { nocase })
      return {
        said: `--ignore ${written}`,
        isNegated,
        glob,
        isOf: ({ fspath, isDirectory }) => {
          return (isDirectory || !glob.isOfDirectory) && glob.isOf(fspath)
        },
      }
    })
  })
  const ofRegexes = ignoreRegex.map((written): Rule => {
    const { pattern, isNegated } = splitNegation(written)
    const regex = new RegExp(pattern, nocase ? 'i' : '')
    return {
      said: `--ignore-regex ${written}`,
      isNegated,
      isOf: ({ fspath, isDirectory }) => {
        // the path of a directory ends in a slash, and a root has it already
        return regex.test(isDirectory && !fspath.endsWith('/') ? `${fspath}/` : fspath)
      },
    }
  })
  return [...ofGlobs, ...ofRegexes]
}
