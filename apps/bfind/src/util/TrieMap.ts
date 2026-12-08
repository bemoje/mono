const VALUE = String.fromCodePoint(0)

type TrieNode = Record<string, unknown>

/**
 * A trie of nested plain objects, one level a character, so that each subtree of `root` can be written to and read
 * from JSON on its own.
 */
export class TrieMap<T> {
  root: TrieNode = Object.create(null) as TrieNode

  get(key: string): T | undefined {
    return this.getNode(key)?.[VALUE] as T | undefined
  }

  set(key: string, value: T): this {
    let node = this.root
    for (const char of key) {
      node = (node[char] ??= Object.create(null)) as TrieNode
    }
    node[VALUE] = value
    return this
  }

  /** The values of the key and of every key that starts with it. */
  *values(prefix: string): Generator<T> {
    const start = this.getNode(prefix)
    if (!start) {
      return
    }
    const stack = [start]
    while (stack.length) {
      const node = stack.pop()!
      for (const key in node) {
        if (key === VALUE) {
          yield node[key] as T
        } else {
          stack.push(node[key] as TrieNode)
        }
      }
    }
  }

  protected getNode(key: string): TrieNode | undefined {
    let node: TrieNode | undefined = this.root
    for (const char of key) {
      node = node[char] as TrieNode | undefined
      if (!node) {
        return
      }
    }
    return node
  }
}
