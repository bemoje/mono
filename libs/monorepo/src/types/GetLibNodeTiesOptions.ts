import type { Workspace } from '../Workspace'

/**
 * Options of `getLibNodeTies`.
 */
export interface GetLibNodeTiesOptions {
  /** The repo root. Defaults to the root of the repo that contains the current working directory. */
  root?: string
  /** The workspaces of the repo. Defaults to `getWorkspaces(root)`. Only those in the libs folder are analyzed. */
  workspaces?: Workspace[]
}
