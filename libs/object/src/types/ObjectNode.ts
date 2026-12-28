/**
 * What `walkObject` gives for each value that it finds in an object.
 */
export type ObjectNode<Root extends object = object> = {
  root: Root
  /** The object or array that holds the node. */
  object: object
  key: string | number
  value: unknown
  propertyPathArray: readonly (string | number)[]
  /** `a.b[0].c`; a key that is empty or holds `.`, `[` or `]` is written `["a.b"]`. */
  propertyPath: string
  isLeaf: boolean
  /** What `value` is. */
  nodeType: 'object' | 'array' | 'leaf'
}
