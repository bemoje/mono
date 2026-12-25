import repo from '../../../../repo.config.ts'
import type { BuildContext } from '../lib/build/BuildContext'
import type { BuildOutcome } from '../lib/build/BuildOutcome'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '../repo/workspaces/Workspace'
import type { WorkspaceKind } from '../repo/workspaces/WorkspaceKind'
import type { WorkspaceLog } from '../lib/WorkspaceLog'
import { buildApp } from '../lib/build/buildApp'
import { buildLib } from '../lib/build/buildLib'
import { checkEachIsLibOrApp } from '../repo/workspaces/checkEachIsLibOrApp'
import colors from 'ansi-colors'
import { createWorkspaceLog } from '../lib/createWorkspaceLog'
import { failRun } from '../lib/failRun'
import fs from 'fs-extra'
import { getBuildSharedInputs } from '../lib/build/getBuildSharedInputs'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
import { parseConcurrency } from '../lib/parseConcurrency'
import { printRunSummary } from '../lib/printRunSummary'
import { runWorkspaceTasks } from '../repo/run/runWorkspaceTasks'
import { selectBuilds } from '../lib/build/selectBuilds'
import { selectWorkspaces } from '../repo/workspaces/selectWorkspaces'
import { summarizeBuilds } from '../lib/build/summarizeBuilds'
import { toError } from '@bemoje/object/toError'

/** What builds one workspace: `buildLib` or `buildApp`. */
type BuildWorkspace = (workspace: Workspace, context: BuildContext, log: WorkspaceLog) => Promise<BuildOutcome>

const BUILDERS: Record<WorkspaceKind, BuildWorkspace> = { lib: buildLib, app: buildApp }

/**
 * `build [workspaces...]`: builds the selected workspaces in this process, up to `--concurrency` at a time (10), in no
 * particular order: a build reads the workspaces it depends on from their source, not from their dist. One that fails
 * does not stop the others. Each line that a build prints has the workspace's name in front, and a summary ends the
 * run. The process exits with 1 when a build failed, or when the selection is not right, and then nothing is built.
 */
export async function buildAction({ args, opts, logger }: RunContextOf<DevkitCommands['build']>): Promise<void> {
  const selectors = args.flat()
  let selected: Workspace[]
  let concurrency: number
  try {
    concurrency = parseConcurrency(opts.concurrency)
    const named = selectors.length ? selectWorkspaces(selectors) : []
    selected = selectBuilds(getWorkspaces(), named, opts)
    checkEachIsLibOrApp(selected, 'built')
  } catch (error) {
    failRun(logger, colors.red(toError(error).message))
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
      const log = createWorkspaceLog(workspace.name, logger)
      try {
        // checkEachIsLibOrApp let only a lib or an app through
        return await BUILDERS[workspace.kind!](workspace, context, log)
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

  printRunSummary(logger, summarizeBuilds(reports))
  const isFailed = reports.some((report) => {
    return report.state !== 'done'
  })
  if (isFailed) {
    process.exitCode = 1
  }
}
