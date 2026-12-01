import type { Workspace } from './Workspace'

/**
 * The file that everything of a workspace is reached from, as a path from the repo root: src/main.ts for an app,
 * src/index.ts for a lib or any other workspace.
 */
export function getWorkspaceEntryPoint(workspace: Workspace): string {
  return `${workspace.relativePath}/src/${workspace.origin === 'apps' ? 'main.ts' : 'index.ts'}`
}
