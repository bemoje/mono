import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { ProgramCall } from '@bemoje/monorepo/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { describeFailedRun } from '../lib/describeFailedRun'
import { findRepoConfig } from '@bemoje/monorepo/findRepoConfig'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from '@bemoje/monorepo/getMissingDependencyCommands'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import { toError } from '@bemoje/object/toError'

/**
 * Adds the dependencies that the workspaces miss: the task `missing-dependencies`. It follows the imports of the entry
 * point of each workspace in 'libs' (index.ts) and 'apps' (main.ts), every one but the playground (a workspace whose
 * package.json has the tag `playground` of repo.config.ts: tried out by hand). The config is read as every command
 * reads it: its problems are left to the commands that check it. For each dependency that a package.json does not list,
 * it names and runs the command of the package manager of the repo (`getPackageManager`) that adds it. Each command
 * runs in the root, one after the other, without waiting in this process; the lines it prints go to the logger (what
 * it writes to stderr to its `error`).
 *
 * @param opts.signal - When aborted, the command that runs is ended and no other starts.
 * @param opts.isFix - When false, it runs nothing.
 * @throws {Error} If a command fails, after the commands after it have run; or when it is stopped.
 * @throws {CheckFailedError} When `isFix` is false, naming every command that would add a missing dependency.
 */
export async function fixMissingDependencies(
  { signal, isFix }: { readonly signal?: AbortSignal; readonly isFix: boolean },
  { logger }: { logger: ConsoleLike }
) {
  const commands: ProgramCall[] = []
  const addCommand = (command: ProgramCall) => {
    logger.info(command.typed)
    commands.push(command)
  }

  // Analyzed once for the whole repo, instead of once per workspace. Its workspaces are the ones looked at.
  const graph = await createDependencyGraph()
  const packageManager = getPackageManager(graph.root)

  const isPlayground = await playgroundOf(graph.root)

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
  if (!isFix) {
    throw new CheckFailedError(
      `Dependencies are missing. These commands add them:\n${commands
        .map(({ typed }) => {
          return typed
        })
        .join('\n')}`
    )
  }
  await runCommands(commands, graph.root, signal, logger)
}

/** Runs the commands in the root, one after the other. */
async function runCommands(
  commands: readonly ProgramCall[],
  root: string,
  signal: AbortSignal | undefined,
  logger: ConsoleLike
) {
  // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
  const failed: string[] = []
  const options = {
    cwd: root,
    cancelSignal: signal,
    reject: false,
    onLine: (line, stream) => {
      return stream === 'stdout' ? logger.log(line) : logger.error(line)
    },
  } satisfies RunPackageManagerOptions
  for (const command of commands) {
    const cmd = command.typed
    try {
      const result = await RUN_FUNCTION_OF_PACKAGE_MANAGER[command.packageManager](command.args, options)
      if (signal?.aborted) {
        throw new Error(`Stopped before the missing dependencies were fixed, while it ran: ${cmd}`)
      }
      if (result.failed) {
        logger.error(`${cmd} ${describeFailedRun(result)}`)
        failed.push(cmd)
      }
    } catch (error) {
      if (signal?.aborted) {
        throw toError(error)
      }
      logger.error(toError(error).message)
      failed.push(cmd)
    }
  }
  if (failed.length) {
    throw new Error(`Could not fix the missing dependencies. These commands failed: ${failed.join(', ')}`)
  }
}

/**
 * Whether a workspace is the playground, tried out by hand: its package.json has the tag `playground` of the repo's
 * repo.config.ts. None is, in a repo without one.
 */
async function playgroundOf(root: string): Promise<(ws: { path: string }) => boolean> {
  const found = await findRepoConfig(root)
  if (!found) {
    return () => {
      return false
    }
  }
  const { tags } = getRepoTags(root, found.config)
  return (ws) => {
    return isTagged(tags, `${ws.path}/${BuiltPackageFile.packageJson}`, 'playground')
  }
}
