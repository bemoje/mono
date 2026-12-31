import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import { normalizeWorkspacePath } from './normalizeWorkspacePath'
import path from 'node:path'
import upath from 'upath'

/**
 * The workspaces that the selectors name, each once, in the order of the list of all workspaces. A selector is a
 * directory name, a path from the repo root, a package name, or a glob over any of those. A comma separates selectors
 * too, but not one inside a glob's braces.
 *
 * @throws If no selector is given, or one of them matches no workspace.
 */
export function selectWorkspaces(selectors: readonly string[]): Workspace[] {
  const patterns = selectors
    .flatMap((selector) => {
      return selector.split(/,(?![^{}]*\})/)
    })
    .map((selector) => {
      return selector.trim()
    })
    .filter(Boolean)
  if (!patterns.length) {
    throw new Error(`No workspace is selected by "${selectors.join(' ')}".`)
  }
  const workspaces = getWorkspaces()
  const selected = new Set<Workspace>()
  for (const selector of patterns) {
    // A slash at the end, a ./ in front or a backslash makes no other path
    const pattern = normalizeWorkspacePath(selector)
    const matches = workspaces.filter((ws) => {
      return [ws.name, ws.path, upath.basename(ws.path)].some((name) => {
        return path.posix.matchesGlob(name, pattern)
      })
    })
    if (!matches.length) {
      throw new Error(`No workspace matches "${selector}".`)
    }
    for (const ws of matches) {
      selected.add(ws)
    }
  }
  return workspaces.filter((ws) => {
    return selected.has(ws)
  })
}
