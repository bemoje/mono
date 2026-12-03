import upath from 'upath'

/**
 * A path written as the paths of the workspaces are (`Workspace.relativePath`, `Workspace.path`): with forward
 * slashes, and without a ./ in front or a slash at the end. 'libs/string/', '.\libs\string\' and './libs/string' are
 * all 'libs/string'.
 */
export function normalizeWorkspacePath(path: string): string {
  return upath.normalize(path).replace(/\/+$/, '')
}
