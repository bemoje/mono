/**
 * The kinds of workspace that the tools of the repo build and publish, each with the folder of the repo root that its
 * workspaces are in: a lib is a workspace in libs/, an app one in apps/. Any other workspace (`scripts`) is of no kind.
 * `getWorkspaceKind` tells the kind of a workspace.
 *
 * The kinds are a convention of the tools: the 'workspaces' patterns of the root package.json only say where
 * workspaces are, not what they are.
 */
export type WorkspaceKind = keyof typeof WorkspaceKind
export const WorkspaceKind = {
  lib: 'libs',
  app: 'apps',
} as const
