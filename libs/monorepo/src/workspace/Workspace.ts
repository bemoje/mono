import type { PackageJson } from '@bemoje/types/PackageJson'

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
  /** Name of the directory that contains the workspace, e.g. 'libs' or 'apps'. */
  origin: string
  /** The parsed package.json of the workspace. */
  packageJson: PackageJson
}
