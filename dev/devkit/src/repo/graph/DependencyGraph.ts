import type { GraphModule } from './GraphModule'
import type { Workspace } from '../workspaces/Workspace'

/**
 * The files of the repo and what they import. Created by `createDependencyGraph`.
 */
export interface DependencyGraph {
  /** Absolute path of the repo root, with forward slashes. */
  root: string
  /** The workspaces of the repo. */
  workspaces: readonly Workspace[]
  /**
   * The files of the repo that were analyzed, by their path relative to the repo root. With `followPackages`, the
   * files of the packages in node_modules too.
   */
  modules: Map<string, GraphModule>
}
