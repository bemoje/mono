/**
 * Interface describing the data yielded by iterateObject for each node in the traversal
 */
export interface IterateObjectYield<T extends object = object, V = unknown> {
  /** The parent object containing the current value */
  object: object
  /** The key or index of the current value in its parent object */
  key: string | number
  /** The value at the current node */
  value: V
  /** Array representation of the path to the current node */
  propertyPathArray: (string | number)[]
  /** Lodash-style property path string (e.g., 'a.b[0].c') */
  propertyPath: string | number | symbol | readonly (string | number | symbol)[]
  /** Whether this node is a primitive value */
  isLeaf: boolean
  /** The type of container at this node */
  nodeType: 'object' | 'array'
  /** Reference to the root object being traversed */
  root: T
}
