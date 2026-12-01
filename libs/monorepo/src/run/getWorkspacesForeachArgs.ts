import type { Workspace } from '../workspace/Workspace'
import { selectWorkspaces } from '../workspace/selectWorkspaces'

/**
 * The arguments for yarn that run a command in the selected workspaces, in topological order:
 * `yarn workspaces foreach --all --topological --exclude <root> ...`. The root is never one of them.
 *
 * @param selectors - One or more comma-separated workspaces, as `selectWorkspaces` takes them: directory names, paths
 * from the repo root, package names or globs, e.g. `string,array`, `libs/string`, `@bemoje/devkit` or
 * `'@bemoje/{string,array}'`. Each workspace they select is included by its package name.
 * @param command - What to run in each of them, e.g. `['run', 'build']`.
 * @param options.parallel - Up to 10 workspaces at a time, each after the ones it depends on. One at a time without.
 * @throws {Error} If the selectors select nothing (empty, or only commas), where yarn would run in every workspace, or
 * one of them matches no workspace.
 */
export function getWorkspacesForeachArgs(
  selectors: string,
  command: string[],
  options: { workspaces: Workspace[]; rootName: string; parallel?: boolean }
): string[] {
  const selected = selectWorkspaces([selectors], options.workspaces)
  return [
    'workspaces',
    'foreach',
    '--all',
    '--topological',
    '--exclude',
    options.rootName,
    '--verbose',
    ...(options.parallel ? ['--parallel', '--jobs', '10'] : []),
    ...selected.flatMap((ws) => ['--include', ws.name]),
    ...command,
  ]
}
