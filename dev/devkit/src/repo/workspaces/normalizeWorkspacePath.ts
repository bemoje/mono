import upath from 'upath'

/**
 * A path written as the paths of the workspaces are: with forward slashes, and without a ./ in front or a slash at the
 * end, however it was typed.
 */
export function normalizeWorkspacePath(path: string): string {
  return upath.normalize(path).replace(/\/+$/, '')
}
