/**
 * The folders of a workspace that devkit knows by name, each in the workspace's own folder: its source, its examples,
 * which are run by hand, and the folder its build is made and checked in. Ask for their paths
 * (`getWorkspaceSrcDirpath`, `getWorkspaceExamplesDirpath`, `getWorkspaceBuildDirpath`); a name alone is for matching
 * a path against.
 */
export type WorkspaceFolder = (typeof WorkspaceFolder)[keyof typeof WorkspaceFolder]
export const WorkspaceFolder = {
  src: 'src',
  examples: 'examples',
  build: 'dist',
} as const
