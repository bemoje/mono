import { TrieMap } from 'mnemonist'

type PathOptions = {
  /** Return paths as arrays of segments instead of strings. */
  array?: boolean
}

type PathType<O extends PathOptions> = O extends { array: true }
  ? string[]
  : O extends { array?: false }
    ? string
    : string | string[]

type TrieNode = { [segment: string]: TrieNode }

/** The key that mnemonist keeps the value of a node under. */
const SENTINEL = (TrieMap as typeof TrieMap & { SENTINEL?: string }).SENTINEL || String.fromCharCode(0)

// Typed without the static `from`, which promises a trie with keys of any type
const TrieMapOfPaths: new <V>(Token: new () => string[]) => TrieMap<string | readonly string[], V> = TrieMap

/**
 * A TrieMap of paths: taken as a string or as segments, split at / and \, and given back joined with /, in no set order.
 * Doubled and trailing slashes do not count: `a//b/` is `a/b`. `.` and `..` are segments as any other, and case is kept.
 *
 * @example
 * ```ts
 * const trie = new PathTrieMap<number>()
 * trie.set('src/index.ts', 1)
 * trie.get('src\\index.ts') // 1
 * trie.find('src') // [['src/index.ts', 1]]
 * for (const [path, value] of trie) {
 *   console.log(path, value) // src/index.ts 1
 * }
 * ```
 */
export class PathTrieMap<V> extends TrieMapOfPaths<V> {
  /** Takes the entries of a Map, pairs of path and value, or an object with paths as keys. */
  static from<V>(
    entries: Iterable<readonly [string | readonly string[], V]> | { readonly [path: string]: V }
  ): PathTrieMap<V> {
    const trie = new PathTrieMap<V>()
    const pairs = Symbol.iterator in entries ? entries : Object.entries(entries)
    for (const [path, value] of pairs) {
      trie.set(path, value)
    }
    return trie
  }

  declare private root: TrieNode

  /** Makes an empty trie; `from` makes one with entries. */
  constructor() {
    super(Array)
  }

  /** The segments a path is kept under; throws a TypeError for one that is a NUL character. */
  protected toSegments(path: string | readonly string[]): string[] {
    if (path.length === 0) {
      return []
    }
    const segments = [path].flat().flatMap((part) => {
      return part.replace(/[\\/]$/, '').split(/[\\/]/)
    })
    const names = segments.filter(Boolean)
    if (names.includes(SENTINEL)) {
      throw new TypeError('A segment of a path cannot be a NUL character')
    }
    return [...toRoot(segments), ...names]
  }

  /** Joins segments with /: the opposite of `toSegments`. */
  protected toPath(segments: string | readonly string[]): string {
    const path = [segments].flat().join('/')
    const isRoot = path === '' && segments.length > 0
    return isRoot ? '/' : path
  }

  /** Removes every path. */
  override clear(): void {
    super.clear()
    this.root = createNode()
  }

  /** The value of exactly this path, not of one below it; undefined when it has none. */
  override get(path: string | readonly string[]): V | undefined {
    return super.get(this.toSegments(path))
  }

  /** Sets the value of the path, in place of the one it had. */
  override set(path: string | readonly string[], value: V): this {
    const segments = this.toSegments(path)
    this.addNodes(segments)
    return super.set(segments, value)
  }

  /** Sets the value that the function returns for the old one, which is undefined when the path has none. */
  override update(path: string | readonly string[], updateFunction: (oldValue: V | undefined) => V): this {
    return this.set(path, updateFunction(this.get(path)))
  }

  /** Deletes exactly this path and leaves what is below it; false when it was not there. */
  override delete(path: string | readonly string[]): boolean {
    return super.delete(this.toSegments(path))
  }

  /** Whether exactly this path was set: false for one that only has paths below it. */
  override has(path: string | readonly string[]): boolean {
    return super.has(this.toSegments(path))
  }

  /**
   * The entries at the path and below it, an empty array when there are none: all for `''`, the absolute ones for `/`.
   * With `{ array: true }` each path is an array of segments.
   */
  override find<O extends PathOptions = { array?: false }>(
    path: string | readonly string[],
    options?: O
  ): Array<[PathType<O>, V]> {
    return super.find(this.toSegments(path)).map(([segments, value]) => {
      return [this.toPathType(segments, options), value]
    })
  }

  /** The same as `keys`: each path that was set, as an array of segments with `{ array: true }`. */
  override *prefixes<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<PathType<O>> {
    for (const segments of super.prefixes()) {
      yield this.toPathType(segments, options)
    }
  }

  /** Each path that was set, as an array of segments with `{ array: true }`. */
  override keys<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<PathType<O>> {
    return this.prefixes(options)
  }

  /** Each path that was set with its value, the path as an array of segments with `{ array: true }`. */
  override *entries<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<[PathType<O>, V]> {
    for (const [segments, value] of super.entries()) {
      yield [this.toPathType(segments, options), value]
    }
  }

  /** The same as `entries()`, with paths as strings. */
  override [Symbol.iterator](): IterableIterator<[string, V]> {
    return this.entries()
  }

  /** An object with paths as keys, which `from` takes. */
  toJSON(): { [path: string]: V } {
    return Object.fromEntries(this)
  }

  private toPathType<O extends PathOptions>(segments: string | readonly string[], options?: O): PathType<O> {
    // PathType says for each O what `array` picks here, which TypeScript cannot follow
    return (options?.array ? segments : this.toPath(segments)) as PathType<O>
  }

  /** Adds the nodes that `super.set` would make as plain objects, where `__proto__` leads to `Object.prototype`. */
  private addNodes(segments: readonly string[]): void {
    let node = this.root
    for (const segment of segments) {
      node = node[segment] ??= createNode()
    }
  }
}

/** The empty segments that make a path absolute: one for `/a`, two for `//server`. */
function toRoot(segments: readonly string[]): string[] {
  const firstName = segments.findIndex(Boolean)
  return firstName === -1 ? [''] : segments.slice(0, Math.min(firstName, 2))
}

function createNode(): TrieNode {
  return Object.create(null) as TrieNode
}
