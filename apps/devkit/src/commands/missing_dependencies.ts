import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ProgramCall } from '@bemoje/monorepo/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { describeFailedRun } from '../lib/describeFailedRun'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from '@bemoje/monorepo/getMissingDependencyCommands'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import { toError } from '@bemoje/object/toError'

/**
 * Adds the dependencies that the workspaces miss: the command `missing-dependencies`. It follows the imports of the entry
 * point of each workspace in 'libs' (index.ts) and 'apps' (main.ts), every one but the playground (a workspace whose
 * package.json has the tag `playground` of repo.config.ts: tried out by hand). The config is read as every command
 * reads it: its problems are left to the commands that check it. For each dependency that a package.json does not list,
 * it names and runs the command of the package manager of the repo (`getPackageManager`) that adds it. Each command
 * runs in the root, one after the other, without waiting in this process; the lines it prints go to the logger (what
 * it writes to stderr to its `error`).
 *
 * @throws {Error} If a command fails, after the commands after it have run.
 */
export async function fixMissingDependencies(ctx: RunContextOf<DevkitCommands['missing-dependencies']>) {
  const { logger } = ctx
  const commands: ProgramCall[] = []
  const addCommand = (command: ProgramCall) => {
    logger.info(command.typed)
    commands.push(command)
  }

  // Analyzed once for the whole repo, instead of once per workspace. Its workspaces are the ones looked at.
  const graph = await createDependencyGraph()
  const packageManager = getPackageManager()

  const isPlayground = playgroundOf()

  for (const ws of graph.workspaces) {
    if (!ws.kind || isPlayground(ws)) {
      continue
    }
    const entryPoint = ws.entryPoint
    if (!fs.existsSync(entryPoint)) {
      continue
    }
    const imports = await getImportsRecursively([entryPoint], { graph })
    getMissingDependencyCommands(ws, imports.local, packageManager).forEach(addCommand)
  }

  if (!commands.length) {
    return
  }
  await runCommands(commands, ctx)
}

/** Runs the commands in the root, one after the other. */
async function runCommands(commands: readonly ProgramCall[], { logger }: RunContextAny) {
  // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
  const failed: string[] = []
  const options = {
    reject: false,
    onLine: (line, stream) => {
      return stream === 'stdout' ? logger.log(line) : logger.error(line)
    },
  } satisfies RunPackageManagerOptions
  for (const command of commands) {
    const cmd = command.typed
    try {
      const result = await RUN_FUNCTION_OF_PACKAGE_MANAGER[command.packageManager](command.args, options)
      if (result.failed) {
        logger.error(`${cmd} ${describeFailedRun(result)}`)
        failed.push(cmd)
      }
    } catch (error) {
      logger.error(toError(error).message)
      failed.push(cmd)
    }
  }
  if (failed.length) {
    throw new Error(`Could not fix the missing dependencies. These commands failed: ${failed.join(', ')}`)
  }
}

/** Whether a workspace is the playground, tried out by hand: its package.json has the tag `playground`. */
function playgroundOf(): (ws: { path: string }) => boolean {
  const { tags } = getRepoTags(repo)
  return (ws) => {
    return isTagged(tags, `${ws.path}/${repo.workspace.packageJson}`, 'playground')
  }
}
