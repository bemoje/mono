import type { IndexBuild } from './IndexBuild'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { isWindows } from '@bemoje/os/isWindows'
import { readGlob } from '../../util/readGlob'
import { splitNegation } from '../../util/splitNegation'
import upath from 'upath'

type Found = { fspath: string; isDirectory: boolean }

// A glob of `--ignore` or a regex of `--ignore-regex`
type Rule = {
  // as it is told of
  said: string
  isNegated: boolean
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
    const rule = this.ignoring.find(isOfFound)
    if (!rule || this.takingOut.some(isOfFound)) {
      return false
    }
    if (this.settings.printScanIgnored) {
      this.log(`Ignored by ${rule.said}: ${found.fspath}`)
    }
    return true
  }
}

function rulesOf({ ignore, ignoreRegex }: IndexBuild['settings']): Rule[] {
  // as the platform names its files
  const nocase = !!isWindows()
  const ofGlobs = ignore.map((written): Rule => {
    const { pattern, isNegated } = splitNegation(written)
    const globs = alternativesOfGlob(upath.toUnix(pattern)).map((alternative) => {
      return readGlob(alternative, { nocase })
    })
    return {
      said: `--ignore ${written}`,
      isNegated,
      isOf: ({ fspath, isDirectory }) => {
        return globs.some((glob) => {
          return (isDirectory || !glob.isOfDirectory) && glob.isOf(fspath)
        })
      },
    }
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
