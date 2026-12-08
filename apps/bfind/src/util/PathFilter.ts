import { EventEmitter } from 'node:events'

type PathKind = 'dirpath' | 'filepath' | 'filename'

/**
 * Filters filesystem paths by regexes to ignore, and emits `invalid` with the kind and the path of each one it
 * ignores.
 */
export class PathFilter extends EventEmitter<{ invalid: [kind: PathKind, fspath: string] }> {
  protected readonly ignored: Record<PathKind, RegExp[]> = { dirpath: [], filepath: [], filename: [] }

  ignore(kind: PathKind, regex: RegExp): this {
    this.ignored[kind].push(regex)
    return this
  }

  validate(kind: PathKind, fspath: string): boolean {
    if (this.ignored[kind].some((regex) => regex.test(fspath))) {
      this.emit('invalid', kind, fspath)
      return false
    }
    return true
  }
}
