/**
 * The file in a workspace's src folder that everything of it is reached from, by the kind of the workspace: the index
 * of a lib (its barrel file, which the task `index-ts` writes) and the main file of an app. A workspace of no kind has an
 * index too. Its path: `Workspace.entryPoint`.
 */
export type WorkspaceEntryFile = (typeof WorkspaceEntryFile)[keyof typeof WorkspaceEntryFile]
export const WorkspaceEntryFile = {
  lib: 'index.ts',
  app: 'main.ts',
} as const
