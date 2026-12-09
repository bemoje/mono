/** No `nodePath` and no `nodeOptions`: execa starts no node by its `node` option, and does nothing with them. */
export type WithoutNodeChildOptions = {
  /** @deprecated Not taken: the child is not started by node. */
  nodePath?: never
  /** @deprecated Not taken: the child is not started by node. */
  nodeOptions?: never
}
