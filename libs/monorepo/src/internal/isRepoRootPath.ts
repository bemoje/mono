import { normalizeWorkspacePath } from './normalizeWorkspacePath'

/** Whether a path from the repo root is the root itself ('.', './', 'libs/..'), as a 'workspaces' pattern can match. */
export function isRepoRootPath(dirpath: string): boolean {
  return normalizeWorkspacePath(dirpath) === '.'
}
