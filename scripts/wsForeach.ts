import { forwardToYarn } from './runYarn'
import { toWorkspaceName } from './toWorkspaceName'

/**
 * Runs a command in every selected workspace, in topological order, via `yarn workspaces foreach`.
 *
 * The first cli arg selects the workspaces: one or more comma-separated libs/ dirnames, workspace names or globs,
 * e.g. `string,array`, `@bemoje/devkit` or `'@bemoje/st*'`. The rest is the command to run in each of them.
 *
 * @param scriptName name of the package.json script, for the usage message
 * @param foreachFlags extra flags for `yarn workspaces foreach`
 */
export function wsForeach(scriptName: string, foreachFlags: string[] = []): void {
  const [selectors, ...args] = process.argv.slice(2)

  if (!selectors) {
    console.error(`Usage: yarn ${scriptName} <workspace>[,<workspace>...] <command> [...args]`)
    process.exit(1)
  }

  // Split on commas, except those inside a glob's braces, e.g. '@bemoje/{string,array}'.
  const includes = selectors
    .split(/,(?![^{}]*\})/)
    .filter(Boolean)
    .flatMap((selector) => ['--include', toWorkspaceName(selector)])

  forwardToYarn([
    'workspaces',
    'foreach',
    '--all',
    '--topological',
    '--exclude',
    'mono',
    '--verbose',
    ...foreachFlags,
    ...includes,
    ...args,
  ])
}
