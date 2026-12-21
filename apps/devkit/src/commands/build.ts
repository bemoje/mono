import repo from '../../../../repo.config.ts'
import type { BuildContext } from '@bemoje/monorepo/BuildContext'
import type { BuildOutcome } from '@bemoje/monorepo/BuildOutcome'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import type { WorkspaceLog } from '../lib/WorkspaceLog'
import { buildApp } from '../lib/buildApp'
import { buildLib } from '../lib/buildLib'
import { checkEachIsLibOrApp } from '@bemoje/monorepo/checkEachIsLibOrApp'
import colors from 'ansi-colors'
import { createWorkspaceLog } from '../lib/createWorkspaceLog'
import { failRun } from '../lib/failRun'
import fs from 'fs-extra'
import { getBuildSharedInputs } from '@bemoje/monorepo/getBuildSharedInputs'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { parseConcurrency } from '@bemoje/monorepo/parseConcurrency'
import { printRunSummary } from '../lib/printRunSummary'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { selectBuilds } from '@bemoje/monorepo/selectBuilds'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { summarizeBuilds } from '@bemoje/monorepo/summarizeBuilds'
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
