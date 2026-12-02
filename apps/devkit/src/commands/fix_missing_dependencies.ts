import type { Logger } from '@bemoje/node/createLogger'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import cp from 'child_process'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from '@bemoje/monorepo/getMissingDependencyCommands'
import { getWorkspaceEntryPoint } from '@bemoje/monorepo/getWorkspaceEntryPoint'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'
import { toError } from '@bemoje/node/toError'

/**
 * Checks for missing dependencies in the workspace and suggests commands to add them.
 * It follows the imports of the entry point of each workspace in 'libs' (index.ts) and 'apps' (main.ts): the ones
 * given, or else every one but apps/playground.
 * If it finds any missing dependencies that are not listed in package.json, it prompts the user to run the suggested commands to add them.
 *
 * @throws {Error} If a command fails, after the commands after it have run.
 */
export async function fixMissingDependencies(
  wsPaths: string[],
  opts: { yes?: boolean; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const asked = new Set(wsPaths.map(toCwdRelative))

  const commands = [] as string[]
  const addCommand = (cmd: string) => {
    logger.info(cmd)
    commands.push(cmd)
  }

  // Analyzed once for the whole repo, instead of once per workspace. Its workspaces are the ones looked at.
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    if (!['libs', 'apps'].includes(ws.origin) || ws.relativePath === 'apps/playground') {
      continue
    }
    if (asked.size && !asked.has(ws.relativePath)) {
      continue
    }

    const entryPoint = getWorkspaceEntryPoint(ws)
    if (!fs.existsSync(entryPoint)) {
      continue
    }

    const imports = await getImportsRecursively([entryPoint], { graph })
    const addCommands = getMissingDependencyCommands(ws, imports.local)
    addCommands.forEach(addCommand)

    // The package.json that those commands change is staged after them
    if (opts.addToStaged && addCommands.length) {
      commands.push(`git add ${ws.relativePath}/package.json`)
    }
  }

  if (!commands.length) {
    return
  }

  if (opts.yes || (await confirmPrompt('Run the above commands to fix missing dependencies?'))) {
    // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
    const failed: string[] = []
    for (const cmd of commands) {
      try {
        cp.execSync(cmd, { stdio: 'inherit' })
      } catch (error) {
        logger.error(toError(error).message)
        failed.push(cmd)
      }
    }
    if (failed.length) {
      throw new Error(`Could not fix the missing dependencies. These commands failed: ${failed.join(', ')}`)
    }
  }
}
