import upath from 'upath'

/**
 * A path written as the paths of the workspaces are: with forward slashes, and without a `./` in front or a slash at
 * the end. `'a/b/'`, `'.\a\b\'` and `'./a/b'` are all `'a/b'`.
 */
export function normalizeWorkspacePath(path: string): string {
  return upath.normalize(path).replace(/\/+$/, '')
}
