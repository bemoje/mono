import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import fs from 'node:fs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { getWorkspacesForeachArgs } from '@bemoje/monorepo/getWorkspacesForeachArgs'
import path from 'node:path'
import { runYarn } from '@bemoje/monorepo/runYarn'
import { toWorkspaceName } from '@bemoje/monorepo/toWorkspaceName'

/**
 * `ws <workspace> <command> [...args]`: runs a yarn command in one workspace, named by its directory name, its path
 * or its package name. The process exits with the exit code of yarn.
 */
export async function wsAction(argv: string[]) {
  const [name, ...args] = argv
  if (!name) {
    console.error('Usage: yarn ws <workspace> <command> [...args]')
    process.exitCode = 1
    return
  }
  process.exitCode = runYarn(['workspace', toWorkspaceName(name, getWorkspaces()), ...args])
}

/**
 * `wsp|wss <workspace>[,<workspace>...] <command> [...args]`: runs a yarn command in every selected workspace, in
 * topological order, via `yarn workspaces foreach`. The selectors are comma-separated directory names, paths, package
 * names or globs, e.g. `string,array`, `@bemoje/devkit` or `'@bemoje/st*'`. The process exits with the exit code of
 * yarn.
 *
 * @param parallel - Up to 10 workspaces at a time. One at a time without.
 */
export async function wsForeachAction(scriptName: string, argv: string[], parallel: boolean) {
  const [selectors, ...args] = argv
  if (!selectors) {
    console.error(`Usage: yarn ${scriptName} <workspace>[,<workspace>...] <command> [...args]`)
    process.exitCode = 1
    return
  }
  const root = getRepoRootDirpath()
  const rootName = JSON.parse(fs.readFileSync(path.join(root, RepoRootFile.packageJson), 'utf8')).name
  let yarnArgs: string[]
  try {
    yarnArgs = getWorkspacesForeachArgs(selectors, args, { workspaces: getWorkspaces(root), rootName, parallel })
  } catch (error) {
    console.error((error as Error).message)
    process.exitCode = 1
    return
  }
  process.exitCode = runYarn(yarnArgs)
}
