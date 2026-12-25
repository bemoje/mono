import type { BuildKindOptions } from './BuildKindOptions'
import type { Workspace } from '../../repo/workspaces/Workspace'
import type { WorkspaceKind } from '../../repo/workspaces/WorkspaceKind'

/**
 * The workspaces to build, in the order of `everyWorkspace`: those that were named, and every lib and app that the
 * options ask for.
 *
 * @throws {Error} If nothing is selected.
 */
export function selectBuilds(
  everyWorkspace: readonly Workspace[],
  named: readonly Workspace[],
  options: BuildKindOptions
): Workspace[] {
  const kinds = new Set<WorkspaceKind>()
  if (options.all || options.allLibs) {
    kinds.add('lib')
  }
  if (options.all || options.allApps) {
    kinds.add('app')
  }
  const selected = everyWorkspace.filter((ws) => {
    return named.includes(ws) || (ws.kind !== undefined && kinds.has(ws.kind))
  })
  if (!selected.length) {
    throw new Error('Nothing is selected to build: pass workspaces, or --all, --all-libs or --all-apps.')
  }
  return selected
}
