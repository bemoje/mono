import type { GraphDependency } from './GraphDependency'
import type { Workspace } from '../workspaces/Workspace'

/**
 * A file of the repo in the dependency graph.
 */
export interface GraphModule {
  /** The file path relative to the repo root, with forward slashes. */
  path: string
  /** The workspace the file belongs to, if any. */
  workspace?: Workspace
  /** Everything the file imports. */
  dependencies: GraphDependency[]
}
