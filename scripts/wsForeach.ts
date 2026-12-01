import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { getWorkspacesForeachArgs } from '@bemoje/monorepo/getWorkspacesForeachArgs'
import { runYarn } from '@bemoje/monorepo/runYarn'
import upath from 'upath'

/**
 * Runs a command in every selected workspace, in topological order, via `yarn workspaces foreach`.
 *
 * The first cli arg selects the workspaces: one or more comma-separated directory names, paths, workspace names or
 * globs, e.g. `string,array`, `@bemoje/devkit` or `'@bemoje/st*'`. The rest is the command to run in each of them.
 *
 * @param scriptName name of the package.json script, for the usage message
 * @param parallel up to 10 workspaces at a time
 */
export function wsForeach(scriptName: string, parallel = false): void {
  const [selectors, ...args] = process.argv.slice(2)
  if (!selectors) {
    console.error(`Usage: yarn ${scriptName} <workspace>[,<workspace>...] <command> [...args]`)
    process.exit(1)
  }
  const root = getRepoRootDirpath()
  const rootName = fs.readJsonSync(upath.join(root, 'package.json')).name
  let yarnArgs: string[]
  try {
    yarnArgs = getWorkspacesForeachArgs(selectors, args, { workspaces: getWorkspaces(root), rootName, parallel })
  } catch (error) {
    console.error((error as Error).message)
    process.exit(1)
  }
  process.exitCode = runYarn(yarnArgs)
}
