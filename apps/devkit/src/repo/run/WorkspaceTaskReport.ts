import type { Workspace } from '../workspaces/Workspace'

/** What became of the task of one workspace. */
export type WorkspaceTaskReport<R> =
  | { workspace: Workspace; state: 'done'; result: R }
  | { workspace: Workspace; state: 'failed'; result?: R; error?: unknown }
  | { workspace: Workspace; state: 'not started'; reason: string }
