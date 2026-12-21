import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'

/** The workspaces that `getUnusedExports` reports on: every lib and every app but those whose path includes `playground`. */
export function getUnusedExportsWorkspaces(): Workspace[] {
  return getWorkspaces().filter((workspace) => {
    return !workspace.path.includes('playground')
  })
}
