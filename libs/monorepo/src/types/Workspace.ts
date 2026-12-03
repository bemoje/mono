import type { WorkspacePackageJson } from './WorkspacePackageJson'

/**
 * A workspace of the monorepo: a directory with a package.json that is matched by the root package.json's
 * 'workspaces' patterns. Plain data, created by `readWorkspace` or `getWorkspaces`.
 */
export interface Workspace {
  /** The package name from the workspace's package.json. */
  name: string
  /** Absolute path of the workspace directory, with forward slashes. */
  path: string
  /** Path of the workspace directory relative to the repo root, e.g. 'libs/string'. */
  relativePath: string
  /**
   * Name of the directory that contains the workspace, e.g. 'libs' or 'apps': of a workspace in the repo root
   * (`scripts`), the name of the root's own folder. Whether it is a lib or an app, `getWorkspaceKind` tells.
   */
  origin: string
  /** The parsed package.json of the workspace, with the settings of devkit (`WorkspacePackageJson`). */
  packageJson: WorkspacePackageJson
}
