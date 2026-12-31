import type * as example from '../../examples/TrieNode.example'

/**
 * A node of a trie of paths: the nodes below it by their segment, and under the key `'\0'` its value, if it has one.
 *
 * @see {@link example}
 */
export type TrieNode<V> = NodesBelow<V> & { '\0'?: V }

// eslint-disable-next-line bemoje/no-data-interface -- TypeScript loses the nodes of a second level when a type alias refers to itself in an intersection
interface NodesBelow<V> {
  [segment: string]: TrieNode<V>
}
