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

const SENTINEL = (TrieMap as typeof TrieMap & { SENTINEL: string }).SENTINEL! as '\0'

// Typed without the static `from`, which promises a trie with keys of any type
const TrieMapOfPaths: new <V>(Token: new () => string[]) => TrieMap<string | readonly string[], V> = TrieMap

/**
 * A TrieMap of paths, split as `toPathArray` does and given back joined with /, in no set order: `./a//b/../c/` is `a/c`,
 * the current folder is `.` and the root is `/`. Case is kept. Segments are taken as `toPathArray` returns them:
 * `['', 'usr']` is `/usr`.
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
   * Takes the entries of a Map or another trie, pairs of path and value, or the parsed JSON of a trie. `revive` makes each
   * value from the one in the source.
   *
   * @example
   * ```ts
   * const json = JSON.stringify(trie)
   * const again = PathTrieMap.from(JSON.parse(json))
   * ```
   */
  static from<V>(
    source: Iterable<readonly [string | readonly string[], V]> | { root: TrieNode<V>; size: number },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    revive?: (value: any, path: readonly string[]) => V
  ): PathTrieMap<V> {
    const trie = new PathTrieMap<V>()
    if (typeof source === 'object' && source !== null && Symbol.iterator in source) {
      for (const [path, value] of source) {
        trie.set(path, revive ? revive(value, toPathArray(path)) : (value as V))
      }
    } else {
      const { root, size } = copyNodes(source.root)
      trie.root = root
      trie.size = size
      if (revive) {
        trie.updateAll((value, path) => {
          return revive(value, path)
        })
      }
    }
    return trie
  }

  declare private root: TrieNode<V>

  /** Makes an empty trie; `from` makes one with entries. */
  constructor() {
    super(Array)
  }

  /** Removes every path. */
  override clear(): void {
    super.clear()
    this.root = createNode()
  }

  /**
   * Replaces each value by what the function returns for it and its path, and returns this trie. When the function
   * throws, the values it replaced before stay replaced.
   */
  updateAll<U>(update: (value: V, path: readonly string[]) => U): PathTrieMap<U> {
    // Without recursion, so that no depth is too much for the call stack
    const pending: Array<{ node: TrieNode<V>; path: string[] }> = [{ node: this.root, path: [] }]
    for (let next = pending.pop(); next; next = pending.pop()) {
      const { node, path } = next
      for (const key in node) {
        if (key === SENTINEL) {
          Reflect.set(node, SENTINEL, update(Reflect.get(node, SENTINEL) as V, path))
        } else {
          pending.push({ node: node[key] as TrieNode<V>, path: [...path, key] })
        }
      }
    }
    return this as unknown as PathTrieMap<U>
  }

  /** The value of exactly this path, not of one below it; undefined when it has none. */
  override get(path: string | readonly string[]): V | undefined {
    return super.get(toSegments(path))
  }

  /** Sets the value of the path, in place of the one it had. */
  override set(path: string | readonly string[], value: V): this {
    const node = addNodes(this.root, toSegments(path))
    if (!(SENTINEL in node)) {
      this.size++
    }
    node[SENTINEL] = value
    return this
  }

  /** Sets the value that the function returns for the old one, which is undefined when the path has none. */
  override update(path: string | readonly string[], updateFunction: (oldValue: V | undefined) => V): this {
    return this.set(path, updateFunction(this.get(path)))
  }

  /** Deletes exactly this path and leaves what is below it; false when it was not there. */
  override delete(path: string | readonly string[]): boolean {
    return super.delete(toSegments(path))
  }

  /** Whether exactly this path was set: false for one that only has paths below it. */
  override has(path: string | readonly string[]): boolean {
    return super.has(toSegments(path))
  }

  /**
   * The entries at the path and below it, for a path that was set or leads to one; an empty array for any other. `.`
   * gives every entry, and `/` every absolute path. With `{ array: true }` each path is an array of segments.
   */
  override find<O extends PathOptions = { array?: false }>(
    path: string | readonly string[],
    options?: O
  ): Array<[PathType<O>, V]> {
    const toPath = createToPath(options)
    return super.find(toSegments(path)).map(([segments, value]) => {
      return [toPath(segments), value]
    })
  }

  /** The same as `keys`: each path that was set, as an array of segments with `{ array: true }`. */
  override *prefixes<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<PathType<O>> {
    yield* this.keys(options)
  }

  /** Each path that was set, as an array of segments with `{ array: true }`. */
  override *keys<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<PathType<O>> {
    const toPath = createToPath(options)
    for (const segments of super.prefixes()) {
      yield toPath(segments)
    }
  }

  /** Each path that was set with its value, the path as an array of segments with `{ array: true }`. */
  override *entries<O extends PathOptions = { array?: false }>(options?: O): IterableIterator<[PathType<O>, V]> {
    const toPath = createToPath(options)
    for (const [segments, value] of super.entries()) {
      yield [toPath(segments), value]
    }
  }

  /** The same as `entries()`, with paths as strings. */
  override [Symbol.iterator](): IterableIterator<[string, V]> {
    return this.entries()
  }

  /** What `JSON.stringify` saves, and `from` loads. */
  protected toJSON() {
    return { root: this.root, size: this.size }
  }
}

/** `toPathArray`, but throws a TypeError for a segment that is a NUL character. */
function toSegments(path: string | readonly string[]): string[] {
  const segments = toPathArray(path)
  if (segments.includes(SENTINEL)) {
    throw new TypeError('A segment of a path cannot be a NUL character')
  }
  return segments
}

/** Creates a function that converts segments to the appropriate path type based on the options. */
function createToPath<O extends PathOptions>(options?: O): (segments: string | readonly string[]) => PathType<O> {
  return (
    options?.array
      ? (segments: string | readonly string[]) => {
          return segments as readonly string[]
        }
      : (segments: string | readonly string[]) => {
          return toPathString(segments as readonly string[])
        }
  ) as (segments: string | readonly string[]) => PathType<O>
}

/** The segments as one path: `.` for none, which is the current folder, and `/` for the root. */
function toPathString(segments: readonly string[]): string {
  if (segments.length === 0) {
    return '.'
  }
  const isRoot = segments.length === 1 && segments[0] === ''
  return isRoot ? '/' : segments.join('/')
}

/** A node without prototype: in a plain object the segment `__proto__` leads to `Object.prototype`. */
function createNode<V>(): TrieNode<V> {
  return Object.create(null) as TrieNode<V>
}

/** Adds the nodes of the path that the trie of `root` does not have, and returns the last one. */
function addNodes<V>(root: TrieNode<V>, segments: readonly string[]): TrieNode<V> {
  let node = root
  for (const segment of segments) {
    node = node[segment] ??= createNode()
  }
  return node
}

/** Copies the node and all below it into nodes without prototype, and counts the values. Without recursion. */
function copyNodes<V>(root: TrieNode<V>): { root: TrieNode<V>; size: number } {
  const rootCopy = createNode<V>()
  let size = 0
  const pending = [{ node: root, copy: rootCopy }]
  for (let next = pending.pop(); next; next = pending.pop()) {
    const { node, copy } = next
    if (typeof node !== 'object' || node === null) {
      throw new TypeError(
        `PathTrieMap.from takes { root, size } with objects in objects as root, not ${String(node)}`
      )
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === SENTINEL) {
        copy[SENTINEL] = node[SENTINEL]
        size++
      } else {
        copy[key] = createNode()
        pending.push({ node: child, copy: copy[key] })
      }
    }
  }
  return { root: rootCopy, size }
}
