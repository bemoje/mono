import { Workspace } from '../../src/repo/workspaces/Workspace'

/**
 * Creates a workspace in the repo root '/repo' for tests, without touching the file system.
 */
export function createTestWorkspace(name: string, path: string, packageJson: object = {}): Workspace {
  return new Workspace({ path, root: '/repo', packageJson: { name, ...packageJson } })
}
