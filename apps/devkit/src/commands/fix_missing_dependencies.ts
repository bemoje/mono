import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import type { ProgramCall } from '@bemoje/monorepo/ProgramCall'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import type { RunPackageManagerOptions } from '@bemoje/run/RunPackageManagerOptions'
import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import { describeFailedRun } from '../lib/describeFailedRun'
import { findRepoConfig } from '@bemoje/monorepo/findRepoConfig'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from '@bemoje/monorepo/getMissingDependencyCommands'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import { runProgram } from '@bemoje/run/runProgram'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'
import { toError } from '@bemoje/node/toError'

/** A command of the package manager, or of git (`git`: its arguments). */
type CommandToFix = ProgramCall | { readonly git: readonly string[]; readonly typed: string }

/**
 * Checks for missing dependencies in the workspace and suggests commands to add them.
 * It follows the imports of the entry point of each workspace in 'libs' (index.ts) and 'apps' (main.ts): the ones
 * given, or else every one but the playground (a workspace whose package.json has the tag `playground` of repo.config.ts:
 * tried out by hand). The config is read as every command reads it: its problems are left to the commands that check it.
 * If it finds any missing dependencies that are not listed in package.json, it prompts the user to run the suggested commands to add them:
 * those of the package manager of the repo (`getPackageManager`), and with `addToStaged` git's.
 * Each command runs in the root, one after the other, without waiting in this process; the lines it prints go
 * to the logger (what it writes to stderr to its `error`).
 *
 * @param opts.signal - When aborted, the command that runs is ended and no other starts.
 * @param opts.isFix - Default false: it runs, stages and asks nothing. The command passes true.
 * @throws {Error} If a command fails, after the commands after it have run; or when it is stopped.
 * @throws {CheckFailedError} When `isFix` is false, naming every command that would add a missing dependency.
 */
export async function fixMissingDependencies(
  wsPaths: string[],
  opts: { yes?: boolean; addToStaged?: boolean; signal?: AbortSignal; isFix?: boolean },
  { logger }: { logger: Logger }
) {
  const { isFix = false } = opts
  const asked = new Set(wsPaths.map(toCwdRelative))

  const commands: CommandToFix[] = []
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
    if (asked.size && !asked.has(ws.path)) {
      continue
    }

    const entryPoint = ws.entryPoint
    if (!fs.existsSync(entryPoint)) {
      continue
    }

    const imports = await getImportsRecursively([entryPoint], { graph })
    const addCommands = getMissingDependencyCommands(ws, imports.local, packageManager)
    addCommands.forEach(addCommand)

    // The package.json that those commands change is staged after them
    if (isFix && opts.addToStaged && addCommands.length) {
      const packageJson = ws.packageJsonPath
      commands.push({ git: ['add', packageJson], typed: `git add ${packageJson}` })
    }
  }

  if (!commands.length) {
    return
  }
  if (!isFix) {
    throw new CheckFailedError(
      `Dependencies are missing. These commands add them:\n${commands.map(({ typed }) => typed).join('\n')}`
    )
  }

  if (opts.yes || (await confirmPrompt('Run the above commands to fix missing dependencies?'))) {
    await runCommands(commands, graph.root, opts.signal, logger)
  }
}

/** Runs the commands in the root, one after the other. */
async function runCommands(
  commands: readonly CommandToFix[],
  root: string,
  signal: AbortSignal | undefined,
  logger: Logger
) {
  // A command that fails does not stop the ones after it, but it fails the whole: a dependency is still missing
  const failed: string[] = []
  const options = {
    cwd: root,
    cancelSignal: signal,
    reject: false,
    onLine: (line, stream) => (stream === 'stdout' ? logger.log(line) : logger.error(line)),
  } satisfies RunPackageManagerOptions
  for (const command of commands) {
    const cmd = command.typed
    try {
      const result = await ('git' in command
        ? runProgram('git', command.git, options)
        : RUN_FUNCTION_OF_PACKAGE_MANAGER[command.packageManager](command.args, options))
      if (signal?.aborted) {
        throw new Error(`Stopped before the missing dependencies were fixed, while it ran: ${cmd}`)
      }
      if (result.failed) {
        logger.error(`${cmd} ${describeFailedRun(result)}`)
        failed.push(cmd)
      }
    } catch (error) {
      if (signal?.aborted) {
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

/**
 * Whether a workspace is the playground, tried out by hand: its package.json has the tag `playground` of the repo's
 * repo.config.ts. None is, in a repo without one.
 */
async function playgroundOf(root: string): Promise<(ws: { path: string }) => boolean> {
  const found = await findRepoConfig(root)
  if (!found) {
    return () => false
  }
  const { tags } = getRepoTags(root, found.config)
  return (ws) => isTagged(tags, `${ws.path}/${BuiltPackageFile.packageJson}`, 'playground')
}
