import type { Workspace } from '../workspace/Workspace'
import { toWorkspaceName } from '../workspace/toWorkspaceName'

/**
 * The arguments for yarn that run a command in the selected workspaces, in topological order:
 * `yarn workspaces foreach --all --topological --exclude <root> ...`. The root is never one of them.
 *
 * @param selectors - One or more comma-separated workspaces: directory names, paths from the repo root, package names
 * or globs, e.g. `string,array`, `libs/string`, `@bemoje/devkit` or `'@bemoje/{string,array}'`. A comma inside a
 * glob's braces does not separate.
 * @param command - What to run in each of them, e.g. `['run', 'build']`.
 * @param options.parallel - Up to 10 workspaces at a time, each after the ones it depends on. One at a time without.
 * @throws {Error} If the selectors select nothing (empty, or only commas): yarn would then run in every workspace.
 */
export function getWorkspacesForeachArgs(
  selectors: string,
  command: string[],
  options: { workspaces: Workspace[]; rootName: string; parallel?: boolean }
): string[] {
  const names = selectors.split(/,(?![^{}]*\})/).filter((selector) => selector.trim())
  if (!names.length) {
    throw new Error(`No workspace is selected by "${selectors}".`)
  }
  return [
    'workspaces',
    'foreach',
    '--all',
    '--topological',
    '--exclude',
    options.rootName,
    '--verbose',
    ...(options.parallel ? ['--parallel', '--jobs', '10'] : []),
    ...names.flatMap((name) => ['--include', toWorkspaceName(name.trim(), options.workspaces)]),
    ...command,
  ]
}
