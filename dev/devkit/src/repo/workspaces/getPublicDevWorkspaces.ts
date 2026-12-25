import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'

/** The dev workspaces whose package.json does not say `"private": true`: `platform-check` fails on each. */
export function getPublicDevWorkspaces(): Workspace[] {
  return getWorkspaces().filter((workspace) => {
    return workspace.kind === 'dev' && !workspace.isPrivate
  })
}
