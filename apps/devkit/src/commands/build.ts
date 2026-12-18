import repo from '../../../../repo.config.ts'
import type { BuildContext } from '../lib/buildWorkspaces'
import type { BuildWorkspace } from '../lib/buildWorkspaces'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import colors from 'ansi-colors'
import { buildApp } from './build_app'
import { buildLib } from './build_lib'
import { createWorkspaceLog } from '../lib/workspaceLog'
import fs from 'fs-extra'
import { getBuildSharedInputs } from '../lib/getBuildSharedInputs'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { parseConcurrency } from '../lib/buildWorkspaces'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { selectBuilds } from '../lib/buildWorkspaces'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { summarizeBuilds } from '../lib/buildWorkspaces'

const BUILDERS: Record<WorkspaceKind, BuildWorkspace> = { lib: buildLib, app: buildApp }

function notBuilt(workspace: Workspace): string {
  return `${workspace.path} is neither a lib nor an app: it is not built`
}

/** What builds the workspace: `buildLib` for a lib, `buildApp` for an app. */
export function builderOf(workspace: Workspace): BuildWorkspace {
  const kind = workspace.kind
  if (!kind) {
    throw new Error(notBuilt(workspace))
  }
  return BUILDERS[kind]
}

/**
 * Checks, before anything is built, that each of the workspaces is a lib or an app.
 *
 * @throws {Error} If one is neither: the message names each.
 */
export function checkBuildable(selected: readonly Workspace[]): void {
  const problems = selected
    .filter((workspace) => {
      return !workspace.kind
    })
    .map(notBuilt)
  if (problems.length) {
    throw new Error(problems.join('\n'))
  }
}

/**
 * `build [workspaces...]`: builds the selected workspaces in this process, up to `--concurrency` at a time (10), in no
 * particular order: a build reads the workspaces it depends on from their source, not from their dist. One that fails
 * does not stop the others. Each line that a build prints has the workspace's name in front, and a summary ends the
 * run. The process exits with 1 when a build failed, or when the selection is not right, and then nothing is built.
 */
export async function buildAction(ctx: RunContextOf<DevkitCommands['build']>): Promise<void> {
  const { logger, opts } = ctx
  const selectors = ctx.args.flat()
  let selected: Workspace[]
  let concurrency: number
  try {
    concurrency = parseConcurrency(opts.concurrency)
    const named = selectors.length ? selectWorkspaces(selectors) : []
    selected = selectBuilds(getWorkspaces(), named, opts)
    checkBuildable(selected)
  } catch (error) {
    logger.error(colors.red((error as Error).message))
    process.exitCode = 1
    return
  }

  const context: BuildContext = {
    rootPackageJson: fs.readJsonSync(repo.paths.packageJson),
    sharedInputs: getBuildSharedInputs(),
    force: !!opts.force,
  }
  logger.log(
    `Building ${selected.length} workspace${selected.length === 1 ? '' : 's'}, up to ${concurrency} at a time`
  )
  const reports = await runWorkspaceTasks(
    selected,
    async (workspace) => {
      const log = createWorkspaceLog(workspace.name, ctx)
      try {
        return await builderOf(workspace)(workspace, context, log)
      } catch (error) {
        log.error(colors.red(error instanceof Error ? (error.stack ?? error.message) : String(error)))
        return { status: 'failed' } as const
      }
    },
    {
      concurrency,
      isFailure: (outcome) => {
        return outcome.status === 'failed'
      },
    }
  )

  const failed = reports.some((report) => {
    return report.state !== 'done'
  })
  logger.log('')
  for (const line of summarizeBuilds(reports)) {
    logger.log(line.startsWith('failed') || line.startsWith('not started') ? colors.red(line) : line)
  }
  if (failed) {
    process.exitCode = 1
  }
}
