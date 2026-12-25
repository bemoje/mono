import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import { normalizeWorkspacePath } from './workspaces/normalizeWorkspacePath'
import path from 'node:path'
import upath from 'upath'

/**
 * The workspaces that the selectors name, each once, in the order of `getWorkspaces`. A selector is a directory name
 * (`string`), a path from the repo root (`libs/string`), a package name (`@bemoje/string`), or a glob over any of
 * those (`'libs/*'`, `'@bemoje/st*'`, `'@bemoje/{string,array}'`). A comma separates selectors too, but not one inside
 * a glob's braces: `string,array` is the same as `string array`.
 *
 * @throws {Error} If no selector is given, or one of them matches no workspace.
 */
export function selectWorkspaces(selectors: string[]): Workspace[] {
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
    // 'libs/string/', './libs/string' and 'libs\string' are paths like any other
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
