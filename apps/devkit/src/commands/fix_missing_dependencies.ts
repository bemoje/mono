import type { Logger } from '@bemoje/node/createLogger'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from '@bemoje/monorepo/getMissingDependencyCommands'
import { getWorkspaceEntryPoint } from '@bemoje/monorepo/getWorkspaceEntryPoint'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspacePackageJsonPath } from '@bemoje/monorepo/getWorkspacePackageJsonPath'
import { runChild } from '@bemoje/monorepo/runChild'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'
import { toError } from '@bemoje/node/toError'

/**
 * Checks for missing dependencies in the workspace and suggests commands to add them.
 * It follows the imports of the entry point of each workspace in 'libs' (index.ts) and 'apps' (main.ts): the ones
 * given, or else every one but apps/playground.
 * If it finds any missing dependencies that are not listed in package.json, it prompts the user to run the suggested commands to add them.
 * Each command runs as a child process, one after the other, without waiting in this process; the lines it prints go
 * to the logger (what it writes to stderr to its `error`).
 *
 * @param opts.signal - When aborted, the command that runs is ended and no other starts.
 * @throws {Error} If a command fails, after the commands after it have run; or when it is stopped.
 */
export async function fixMissingDependencies(
  wsPaths: string[],
  opts: { yes?: boolean; addToStaged?: boolean; signal?: AbortSignal },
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
    if (!getWorkspaceKind(ws) || ws.relativePath === 'apps/playground') {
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
      commands.push(`git add ${getWorkspacePackageJsonPath(ws, 'root')}`)
    }
  }

  if (!commands.length) {
    return
  }

  if (opts.yes || (await confirmPrompt('Run the above commands to fix missing dependencies?'))) {
    // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
    const failed: string[] = []
    for (const cmd of commands) {
      // Each word is an argument: the commands are made of names and versions, none with a space
      const [command, ...args] = cmd.split(' ')
      try {
        const { exitCode } = await runChild(command, args, {
          signal: opts.signal,
          onLine: (line, stream) => (stream === 'stdout' ? logger.log(line) : logger.error(line)),
        })
        if (opts.signal?.aborted) {
          throw new Error(`Stopped before the missing dependencies were fixed, while it ran: ${cmd}`)
        }
        if (exitCode !== 0) {
          logger.error(`${cmd} failed with exit code ${exitCode}`)
          failed.push(cmd)
        }
      } catch (error) {
        if (opts.signal?.aborted) {
          throw error
        }
        logger.error(toError(error).message)
        failed.push(cmd)
      }
    }
    if (failed.length) {
      throw new Error(`Could not fix the missing dependencies. These commands failed: ${failed.join(', ')}`)
    }
  }
}
