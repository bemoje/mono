import type { TrieNode } from './types/TrieNode'
import { TrieMap } from 'mnemonist'
import { toPathArray } from './toPathArray'

type PathOptions = {
  /** Return paths as arrays of segments instead of strings. */
  array?: boolean
}

type PathType<O extends PathOptions> = O extends { array: true }
  ? string[]
  : O extends { array?: false }
    ? string
    : string | string[]

/** The key that mnemonist keeps the value of a node under. Read when needed, so that a bundler can leave mnemonist out. */
const getSentinel = () => {
  return (TrieMap as typeof TrieMap & { SENTINEL?: string }).SENTINEL || String.fromCharCode(0)
}

// Typed without the static `from`, which promises a trie with keys of any type
const TrieMapOfPaths: new <V>(Token: new () => string[]) => TrieMap<string | readonly string[], V> = TrieMap

/**
 * A TrieMap of paths, split as `toPathArray` does and given back joined with /, in no set order: `./a//b/../c/` is `a/c`,
 * and `''` is `.`. Case is kept. Segments are for relative paths: `['', 'usr']` is `usr`, so give `/usr` as a string.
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
  /**
   * Takes the entries of a Map or another trie, pairs of path and value, or the root node of a trie, as its JSON holds it.
   *
   * @example
   * ```ts
   * const text = JSON.stringify(trie)
   * const again = PathTrieMap.from(JSON.parse(text))
   * ```
   */
  static from<V>(source: Iterable<readonly [string | readonly string[], V]> | TrieNode<V>): PathTrieMap<V> {
    const trie = new PathTrieMap<V>()
    if (isObject(source) && Symbol.iterator in source) {
      for (const [path, value] of source) {
        trie.set(path, value)
      }
    } else {
      trie.root = copyNodes(source)
      trie.size = [...trie.values()].length
    }
    return trie
  }

  declare private root: TrieNode<V>

  /** Makes an empty trie; `from` makes one with entries. */
  constructor() {
    super(Array)
  }

  /** `toPathArray`, but throws a TypeError for a segment that is a NUL character. */
  protected toSegments(path: string | readonly string[]): string[] {
    const segments = toPathArray(path)
    if (segments.includes(getSentinel())) {
      throw new TypeError('A segment of a path cannot be a NUL character')
    }
    return segments
  }

  /** Joins segments with /. */
  protected toPath(segments: string | readonly string[]): string {
    return [segments].flat().join('/')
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
   * The entries at the path and below it, for a path that was set or leads to one; an empty array for any other. For
   * everything there is `entries`: `.` does not lead to the relative paths, nor `/` to the absolute ones.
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

function createNode<V>(): TrieNode<V> {
  return Object.create(null) as TrieNode<V>
}

/** Copies the node and all below it, without recursion, so that no depth is too much for the call stack. */
function copyNodes<V>(root: TrieNode<V>): TrieNode<V> {
  const sentinel = getSentinel()
  const rootCopy = createNode<V>()
  const pending = [{ node: root, copy: rootCopy }]
  for (let next = pending.pop(); next; next = pending.pop()) {
    const { node, copy } = next
    // What was JSON can be anything
    if (!isObject(node)) {
      throw new TypeError(
        `PathTrieMap.from takes an iterable of [path, value], or the root node of a trie: objects in objects, not ${String(node)}`
      )
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === sentinel) {
        copy[key] = child
      } else {
        copy[key] = createNode()
        pending.push({ node: child, copy: copy[key] })
      }
    }
  }
  return rootCopy
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null
}
