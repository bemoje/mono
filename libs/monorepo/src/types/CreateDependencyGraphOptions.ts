import type { Workspace } from '../Workspace'

/**
 * Options of `createDependencyGraph`.
 */
export interface CreateDependencyGraphOptions {
  /** The repo root. Defaults to the root of the repo that contains the current working directory. */
  root?: string
  /**
   * The files and directories to start from. Relative paths are resolved against the repo root.
   * Everything they import is followed, also into other workspaces. Defaults to the 'src' directory of every
   * workspace (`getWorkspaceSrcDirpaths`).
   */
  entries?: string[]
  /** Whether to include test files (*.test.* and *.spec.*, `TestExtnamePrefixes`). Defaults to false. */
  includeTests?: boolean
  /**
   * Whether to include the files named as config (*.config.*, `SemanticExtnamePrefix.config`), which a config of code
   * is (eslint.config.ts), with what they import: give them in `entries` too, as they are in no src folder. Defaults
   * to false.
   */
  includeConfigs?: boolean
  /** The workspaces of the repo. Defaults to `getWorkspaces(root)`. */
  workspaces?: Workspace[]
  /**
   * Whether to follow imports into the packages in node_modules too. Their files are then modules of the graph,
   * without a workspace. Defaults to false.
   */
  followPackages?: boolean
  /**
   * Whom the imports of packages are resolved for. Defaults to 'node': the conditions import, require, node, default
   * and types. 'browser' resolves as a browser bundler does: the conditions browser, import and default, the main
   * fields browser, module and main, and the aliases of the browser field.
   */
  resolveFor?: 'node' | 'browser'
}
