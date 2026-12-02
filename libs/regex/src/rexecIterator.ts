// 'util' and not 'node:util': the declaration file of the build does not find InspectOptions in 'node:util'
import type { InspectOptions } from 'node:util'
import { inspect } from 'node:util'
import lineColumnFinder from './internal/lineColumnFinder'

/**
 * Represents a capturing group within a regular expression match.
 */
class RegexGroup {
  constructor(
    protected getString: () => string,
    protected findLineColumn: (index: number) => { line: number; column: number },
    public index: number,
    public lastIndex: number
  ) {}

  /**
   * The location of the start of the match in terms of line and column. It is looked up when it is read.
   */
  get location(): { line: number; column: number } {
    return this.findLineColumn(this.index)
  }

  /**
   * The location of the end of the match in terms of line and column. It is looked up when it is read.
   */
  get lastLocation(): { line: number; column: number } {
    return this.findLineColumn(this.lastIndex)
  }

  /**
   * The substring of the original string that this group matches.
   */
  get match(): string {
    return this.getString().slice(this.index, this.lastIndex)
  }

  toJSON() {
    return {
      index: this.index,
      lastIndex: this.lastIndex,
      location: this.location,
      lastLocation: this.lastLocation,
      match: this.match,
    }
  }

  [inspect.custom](_: number, options: InspectOptions, inspect: <T>(value: T, options: InspectOptions) => string) {
    return inspect(this.toJSON(), options)
  }
}

/**
 * Represents a full match of a regular expression, including its capturing groups.
 */
class RexecMatch<GroupNames extends string = string> extends RegexGroup {
  /**
   * The capturing groups of the match, keyed by their names.
   */
  public groups: Record<GroupNames, RegexGroup | undefined>

  constructor(
    getString: () => string,
    findLineColumn: (index: number) => { line: number; column: number },
    execMatch: RegExpExecArray,
    regex: RegExp
  ) {
    super(getString, findLineColumn, execMatch.index, regex.lastIndex)
    this.groups = {} as Record<GroupNames, RegexGroup | undefined>
    for (const [name, range] of Object.entries(execMatch.indices!.groups ?? {})) {
      this.groups[name as GroupNames] = range
        ? new RegexGroup(getString, findLineColumn, range[0], range[1])
        : undefined
    }
  }

  toJSON() {
    return {
      ...super.toJSON(),
      groups: this.groups,
    }
  }
}

/**
 * Returns an iterator over all matches of the given regular expression in the provided string. Each match includes its capturing groups.
 */
export function* rexecIterator<GroupNames extends string = string>(
  regex: RegExp,
  string: string
): Generator<RexecMatch<GroupNames>> {
  // A regex of its own, with the g flag to find every match and the d flag to get where each group is. The given
  // regex may have either already, and a flag given twice is an error.
  const clone = new RegExp(regex.source, [...new Set(`${regex.flags}gd`)].join(''))
  const getString = () => string
  const findLineColumn = lineColumnFinder(getString)

  let match
  while ((match = clone.exec(string)) !== null) {
    yield new RexecMatch<GroupNames>(getString, findLineColumn, match, clone)

    // After a match that is empty, exec would find it again at the same place, forever: step past it, a whole
    // character with the u or v flag, as matchAll does
    if (match[0] === '') {
      const wholeCharacters = clone.unicode || clone.unicodeSets
      clone.lastIndex += wholeCharacters && string.codePointAt(clone.lastIndex)! > 0xff_ff ? 2 : 1
    }
  }
}
