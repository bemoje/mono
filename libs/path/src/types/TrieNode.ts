/**
 * A node of a `PathTrieMap`: the nodes below it by their segment, and under the key `'\0'` its value, if it has one.
 *
 * @example
 * ```ts
 * // The root of a trie with the value 1 for '/usr' and 2 for 'src'
 * { '': { usr: { '\0': 1 } }, src: { '\0': 2 } }
 * ```
 */
export type TrieNode<V> = NodesBelow<V> & { '\0'?: V }

// An interface, as TypeScript loses the nodes of a second level when a type alias refers to itself in an intersection
interface NodesBelow<V> {
  [segment: string]: TrieNode<V>
}
