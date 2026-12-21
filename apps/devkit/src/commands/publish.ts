import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { PublishOutcome } from '@bemoje/monorepo/PublishOutcome'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceLog } from '../lib/WorkspaceLog'
import type { WorkspaceTaskReport } from '@bemoje/monorepo/WorkspaceTaskReport'
import { checkEachIsLibOrApp } from '@bemoje/monorepo/checkEachIsLibOrApp'
import colors from 'ansi-colors'
import { createWorkspaceLog } from '../lib/createWorkspaceLog'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { failRun } from '../lib/failRun'
import { getPendingVersionBumps } from '@bemoje/monorepo/getPendingVersionBumps'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { parseConcurrency } from '@bemoje/monorepo/parseConcurrency'
import { planPublishing } from '@bemoje/monorepo/planPublishing'
import { printRunSummary } from '../lib/printRunSummary'
import { readEnvFileValue } from '@bemoje/monorepo/readEnvFileValue'
import { runProgram } from '@bemoje/run/runProgram'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { summarizePublishing } from '@bemoje/monorepo/summarizePublishing'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'
import { waitUntilNpmPublishUpdatesRegistry } from '@bemoje/monorepo/waitUntilNpmPublishUpdatesRegistry'
import { withNpmUserconfig } from '@bemoje/monorepo/withNpmUserconfig'

/** What a publish to npm is given besides the workspace. */
type NpmPublish = { readonly userconfig: string; readonly token: string; readonly isDryRun: boolean }

/**
 * `publish <workspaces...>`: publishes the finished build of each selected workspace, in .dist (`build` puts it
 * there), to npm, authenticating with NPM_TOKEN, in this process, up to `--concurrency` at a time
 * (10), each only when the selected workspaces it depends on are published. After npm accepts a package, the task
 * waits until npm serves that version (`waitUntilNpmPublishUpdatesRegistry`; not on a dry run): npm takes minutes to
 * serve what it accepted, and a workspace that depends on it starts only then. After a failure nothing new is started.
 * A summary ends the run (`summarizePublishing`). The process exits with 1 when anything failed, was not served in
 * time or was not started.
 *
 * Nothing is done, and that is success, for a workspace that is private and for one whose version in the package.json
 * of its build npm already has (`planPublishing`). Refuses, once for the whole run and only when something is about to
 * be published, while the changesets CLI shows version bumps that are not applied yet: `changeset version` adds its
 * bump to the version that is in package.json, so publishing before it gives a package two releases for one change.
 *
 * NPM_TOKEN is taken from the environment (CI), or else from the .env file in the repo root. For npm not to ask for a
 * one-time password, it has to be a granular access token with "Bypass 2FA". The token is never printed: npm reads it
 * from the environment through a config file that names the variable, not the value (`withNpmUserconfig`).
 */
export async function publishAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['publish']>): Promise<void> {
  const [selectors] = args
  const isDryRun = !!opts.dryRun
  let selected: Workspace[]
  let concurrency: number
  try {
    concurrency = parseConcurrency(opts.concurrency)
    selected = selectWorkspaces(selectors)
    checkEachIsLibOrApp(selected, 'published')
  } catch (error) {
    failRun(logger, colors.red(toError(error).message))
    return
  }

  // What each would need, asked of npm for all at once: nothing is published before every answer is in
  const plans = await runWorkspaceTasks(selected, planPublishing, { concurrency })
  const specs = new Map(
    plans.flatMap((report) => {
      return report.state === 'done' && report.result.status === 'publish'
        ? [[report.workspace, report.result] as const]
        : []
    })
  )
  const toPublish = [...specs.keys()]
  const end = (published: WorkspaceTaskReport<PublishOutcome>[], notStartedReason?: string) => {
    printRunSummary(logger, summarizePublishing({ selected, plans, published, isDryRun, notStartedReason }))
    const isIncomplete = published.some((report) => {
      return report.state !== 'done'
    })
    if (isIncomplete || notStartedReason !== undefined) {
      process.exitCode = 1
    }
  }

  const failedPlans = plans.flatMap((report) => {
    return report.state === 'failed' ? [report] : []
  })
  for (const { workspace, error } of failedPlans) {
    createWorkspaceLog(workspace.name, logger).error(colors.red(toError(error).message))
  }
  if (failedPlans.length) {
    process.exitCode = 1
    return end([], toPublish.length ? 'an earlier step failed' : undefined)
  }
  if (!toPublish.length) {
    return end([])
  }

  const pending = await getPendingVersionBumps()
  if (pending === undefined) {
    failRun(
      logger,
      colors.red('Could not tell whether version bumps are pending: `yarn run -B changeset status` failed.')
    )
    return end([], 'version bumps could not be checked')
  }
  if (pending.length) {
    failRun(
      logger,
      colors.red(
        `Not publishing: version bumps are pending in ${repo.paths.changesets}.\n${pending.join('\n')}\nRun \`yarn dk changeset version\` first, then build and publish.`
      )
    )
    return end([], 'version bumps are pending')
  }

  const envFile = upath.join(getRepoRootDirpath(), repo.paths.env)
  const token = process.env.NPM_TOKEN || readEnvFileValue(envFile, 'NPM_TOKEN')
  if (!token) {
    failRun(logger, colors.red(`NPM_TOKEN is not set and was not found in ${envFile}`))
    return end([], 'no NPM_TOKEN')
  }

  await withNpmUserconfig(async (userconfig) => {
    const published = await runWorkspaceTasks(
      toPublish,
      async (workspace) => {
        return await publishWorkspace(
          workspace,
          // there is one: the workspace is one of its keys
          specs.get(workspace)!,
          { userconfig, token, isDryRun },
          createWorkspaceLog(workspace.name, logger)
        )
      },
      {
        concurrency,
        dependenciesFirst: true,
        stopAfterFailure: true,
        isFailure: (outcome) => {
          return outcome !== 'published'
        },
      }
    )
    end(published)
  })
}

/** Publishes the build of a workspace in .dist with npm, and waits until npm serves it (not on a dry run). */
async function publishWorkspace(
  workspace: Workspace,
  { name, version }: { name: string; version: string },
  npm: NpmPublish,
  log: WorkspaceLog
): Promise<PublishOutcome> {
  log.log(`Publishing ${name}@${version}${npm.isDryRun ? ' (dry run)' : ''}`)
  const result = await runProgram(
    'npm',
    ['publish', '--access', 'public', '--userconfig', npm.userconfig, ...(npm.isDryRun ? ['--dry-run'] : [])],
    {
      cwd: workspace.absolute(workspace.distDir),
      env: { NPM_TOKEN: npm.token },
      reject: false,
      onLine: log.line,
    }
  )
  if (result.failed) {
    log.error(colors.red(`npm publish ${describeFailedRun(result)}`))
    return 'failed'
  }
  return npm.isDryRun ? 'published' : await waitUntilServed(name, version, log)
}

/** Waits until npm serves a version it accepted: 'not served' when it does not in time. */
async function waitUntilServed(name: string, version: string, log: WorkspaceLog): Promise<PublishOutcome> {
  log.log(`Waiting until npm serves ${name}@${version}`)
  try {
    await waitUntilNpmPublishUpdatesRegistry(name, version)
  } catch (error) {
    log.error(colors.red(toError(error).message))
    return 'not served'
  }
  log.log(`npm serves ${name}@${version}`)
  return 'published'
}
