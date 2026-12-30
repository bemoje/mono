import { normalizeWorkspacePath } from './normalizeWorkspacePath'

/**
 * Whether a path from the repo root is the root itself, which a 'workspaces' pattern can match in more forms than one:
 * '.', './', or into a directory and out again.
 */
export function isRepoRootPath(dirpath: string): boolean {
  return normalizeWorkspacePath(dirpath) === '.'
}
