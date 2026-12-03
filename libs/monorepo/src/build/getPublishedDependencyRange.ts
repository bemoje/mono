import type { Workspace } from '../workspace/Workspace'
import { findImportedWorkspace } from '../workspace/findImportedWorkspace'

/**
 * The range of a dependency as the published package.json has it. A `workspace:` range stands for the version that
 * the workspace of that name has now, as yarn publishes it: 'workspace:^' is '^1.2.3', 'workspace:~' is '~1.2.3',
 * 'workspace:*' is '1.2.3', and 'workspace:^1.0.0' is '^1.0.0'. Any other range is published as it is.
 *
 * @throws {Error} If a `workspace:` range names a package that no workspace has the name of.
 */
export function getPublishedDependencyRange(name: string, range: string, workspaces: Workspace[]): string {
  if (!range.startsWith('workspace:')) {
    return range
  }
  const version = findImportedWorkspace(name, workspaces)?.packageJson.version
  if (!version) {
    throw new Error(`${name} has the range ${range}, but no workspace with a version has that name`)
  }
  const wanted = range.slice('workspace:'.length)
  return wanted === '*' ? version : ['^', '~'].includes(wanted) ? `${wanted}${version}` : wanted
}
