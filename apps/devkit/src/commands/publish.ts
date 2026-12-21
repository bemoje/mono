import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceTaskReport } from '@bemoje/monorepo/WorkspaceTaskReport'
import colors from 'ansi-colors'
import type { WorkspaceLog } from '../lib/workspaceLog'
import { createWorkspaceLog } from '../lib/workspaceLog'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import { formatRunSummary } from '../lib/formatRunSummary'
import fs from 'fs-extra'
import { getPrivateWorkspaceDependencies } from '@bemoje/monorepo/getPrivateWorkspaceDependencies'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import os from 'node:os'
import { parseConcurrency } from '../lib/buildWorkspaces'
import { runChangesetCli } from '../lib/runChangesetCli'
import { runProgram } from '@bemoje/run/runProgram'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import upath from 'upath'
import util from 'node:util'
import { waitUntilNpmPublishUpdatesRegistry } from '@bemoje/monorepo/waitUntilNpmPublishUpdatesRegistry'

/** What publishing would do with one workspace, as found before anything is published. */
type Plan =
  { status: 'private' } | { status: 'already on npm' } | { status: 'publish'; name: string; version: string }

/** What became of the publishing of one workspace: npm refused it, or accepted it and does not serve it yet. */
type Outcome = 'published' | 'failed' | 'not served'

/**
 * `publish <workspaces...>`: publishes the finished build of each selected workspace, in .dist (`build` puts it
 * there), to npm, authenticating with NPM_TOKEN, in this process, up to `--concurrency` at a time
 * (10), each only when the selected workspaces it depends on are published. After npm accepts a package, the task
 * waits until npm serves that version (`waitUntilNpmPublishUpdatesRegistry`; not on a dry run): npm takes minutes to
 * serve what it accepted, and a workspace that depends on it starts only then. After a failure nothing new is started.
 * A summary ends the run: published, published but not served by npm yet (the wait ran out: nothing failed, and
 * running the publish again later is safe, as the version is then already on npm), already on npm, private, failed,
 * not started. The process exits with 1 when anything failed, was not served in time or was not started.
 *
 * Nothing is done, and that is success, for a workspace that is private and for one whose version in the package.json
 * of its build npm already has. Refuses, once for the whole run and only when something is about to be published,
 * while the changesets CLI shows version bumps that are not applied yet: `changeset version` adds its bump to the
 * version that is in package.json, so publishing before it gives a package two releases for one change.
 * A build that depends on a workspace that is private fails before anything is published: npm does not have that
 * workspace, so the package could not be installed (`getPrivateWorkspaceDependencies`).
 *
 * NPM_TOKEN is taken from the environment (CI), or else from the .env file in the repo root. For npm not to ask for a
 * one-time password, it has to be a granular access token with "Bypass 2FA". The token is never printed: npm reads it
 * from the environment through a config file that names the variable, not the value.
 */
export async function publishAction(ctx: RunContextOf<DevkitCommands['publish']>): Promise<void> {
  const { opts, logger } = ctx
  const [selectors] = ctx.args
  const fail = (message: string) => {
    logger.error(colors.red(message))
    process.exitCode = 1
  }
  let selected: Workspace[]
  let concurrency: number
  try {
    concurrency = parseConcurrency(opts.concurrency)
    selected = selectWorkspaces(selectors)
  } catch (error) {
    return fail((error as Error).message)
  }
  const notPublished = selected.filter((ws) => {
    return !ws.kind
  })
  if (notPublished.length) {
    return fail(
      notPublished
        .map((ws) => {
          return `${ws.path} is neither a lib nor an app: it is not published`
        })
        .join('\n')
    )
  }

  // What each would need, asked of npm for all at once: nothing is published before every answer is in
  const plans = await runWorkspaceTasks(selected, planPublishing, { concurrency })
  for (const report of plans) {
    if (report.state === 'failed') {
      createWorkspaceLog(report.workspace.name, ctx).error(colors.red(String((report.error as Error).message)))
    }
  }

  const planOf = (ws: Workspace) => {
    const report = plans.find((r) => {
      return r.workspace === ws
    })!
    return report.state === 'done' ? report.result : undefined
  }
  const toPublish = selected.filter((ws) => {
    return planOf(ws)?.status === 'publish'
  })
  const summarize = (published: WorkspaceTaskReport<Outcome>[], notStartedReason?: string) => {
    const names = (keep: (ws: Workspace) => boolean) => {
      return selected.filter(keep).map((ws) => {
        return ws.name
      })
    }
    const publishReport = (ws: Workspace) => {
      return published.find((r) => {
        return r.workspace === ws
      })
    }
    const notServed = (ws: Workspace) => {
      const report = publishReport(ws)
      return report?.state === 'failed' && report.result === 'not served'
    }
    logger.log('')
    for (const line of formatRunSummary([
      [
        opts.dryRun ? 'published, dry run' : 'published',
        names((ws) => {
          return publishReport(ws)?.state === 'done'
        }),
      ],
      ['published, not served by npm yet', names(notServed)],
      [
        'already on npm',
        names((ws) => {
          return planOf(ws)?.status === 'already on npm'
        }),
      ],
      [
        'private',
        names((ws) => {
          return planOf(ws)?.status === 'private'
        }),
      ],
      [
        'failed',
        names((ws) => {
          return (
            plans.find((r) => {
              return r.workspace === ws
            })!.state === 'failed' ||
            (publishReport(ws)?.state === 'failed' && !notServed(ws))
          )
        }),
      ],
      [
        `not started${notStartedReason ? `, ${notStartedReason}` : ''}`,
        names((ws) => {
          return (
            toPublish.includes(ws) &&
            (notStartedReason !== undefined || publishReport(ws)?.state === 'not started')
          )
        }),
      ],
    ])) {
      logger.log(line.startsWith('failed') || line.startsWith('not started') ? colors.red(line) : line)
    }
    if (selected.some(notServed)) {
      logger.log('Running the publish again later is safe: a version npm serves by then is "already on npm".')
    }
    if (
      published.some((r) => {
        return r.state !== 'done'
      }) ||
      notStartedReason !== undefined
    ) {
      process.exitCode = 1
    }
  }

  if (
    plans.some((report) => {
      return report.state === 'failed'
    })
  ) {
    process.exitCode = 1
    return summarize([], toPublish.length ? 'an earlier step failed' : undefined)
  }
  if (!toPublish.length) {
    return summarize([])
  }

  const pending = await getPendingVersionBumps()
  if (pending === undefined) {
    fail('Could not tell whether version bumps are pending: `yarn run -B changeset status` failed.')
    return summarize([], 'version bumps could not be checked')
  }
  if (pending.length) {
    fail(
      `Not publishing: version bumps are pending in ${repo.paths.changesets}.\n${pending.join('\n')}\nRun \`yarn dk changeset version\` first, then build and publish.`
    )
    return summarize([], 'version bumps are pending')
  }

  const envFile = upath.join(getRepoRootDirpath(), repo.paths.env)
  const token = process.env.NPM_TOKEN || readEnvFileValue(envFile, 'NPM_TOKEN')
  if (!token) {
    fail(`NPM_TOKEN is not set and was not found in ${envFile}`)
    return summarize([], 'no NPM_TOKEN')
  }

  // The config file names the variable: npm expands it from the environment, so the token is in no file
  const userconfig = upath.join(fs.mkdtempSync(upath.join(os.tmpdir(), 'npm-publish-')), 'publish.npmrc')
  fs.writeFileSync(userconfig, '//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n')
  try {
    const published = await runWorkspaceTasks(
      toPublish,
      async (workspace): Promise<Outcome> => {
        const log = createWorkspaceLog(workspace.name, ctx)
        const { name, version } = planOf(workspace) as { name: string; version: string }
        const spec = `${name}@${version}`
        log.log(`Publishing ${spec}${opts.dryRun ? ' (dry run)' : ''}`)
        const result = await runProgram(
          'npm',
          ['publish', '--access', 'public', '--userconfig', userconfig, ...(opts.dryRun ? ['--dry-run'] : [])],
          {
            cwd: workspace.absolute(workspace.distDir),
            env: { NPM_TOKEN: token },
            reject: false,
            onLine: log.line,
          }
        )
        if (result.failed) {
          log.error(colors.red(`npm publish ${describeFailedRun(result)}`))
          return 'failed'
        }
        return opts.dryRun ? 'published' : await waitUntilServed(name, version, log)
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
    summarize(published)
  } finally {
    fs.removeSync(upath.dirname(userconfig))
  }
}

/** What publishing would do with one workspace. */
async function planPublishing(workspace: Workspace): Promise<Plan> {
  // A workspace that is private is not published, and not built either: there is no build
  if (workspace.isPrivate) {
    return { status: 'private' }
  }
  const distPackageJson = upath.join(workspace.distDir, repo.workspace.packageJson)
  if (!fs.existsSync(workspace.absolute(distPackageJson))) {
    throw new Error(`${distPackageJson} is not there: build it first`)
  }
  const built = fs.readJsonSync(workspace.absolute(distPackageJson))
  const { name, version } = built
  // When npm already has this version there is nothing to publish: asked for by name and version, so it also
  // holds when the version on npm is not the latest one
  if ((await getPublishedVersion(name, version)) === version) {
    return { status: 'already on npm' }
  }
  // What the build needs installed with it has to be on npm too, and a workspace that is private never is
  const held = getPrivateWorkspaceDependencies(built)
  if (held.length) {
    throw new Error(
      `${name}@${version} depends on what is private, and so not on npm: ${held.join(', ')}. ${name} could not be installed. Take "private" out of the package.json of each so that it is published too, or take the dependency out.`
    )
  }
  return { status: 'publish', name, version }
}

/** Waits until npm serves a version it accepted: 'not served' when it does not in time. */
async function waitUntilServed(name: string, version: string, log: WorkspaceLog): Promise<Outcome> {
  log.log(`Waiting until npm serves ${name}@${version}`)
  try {
    await waitUntilNpmPublishUpdatesRegistry(name, version)
  } catch (error) {
    log.error(colors.red((error as Error).message))
    return 'not served'
  }
  log.log(`npm serves ${name}@${version}`)
  return 'published'
}

/**
 * The version bumps that `changeset version` would apply, one line each, from `changeset status` of the changesets
 * CLI. Undefined when that cannot be asked. It fails when nothing differs from the base branch and there is no
 * changeset at all: nothing is pending then.
 */
async function getPendingVersionBumps(): Promise<string[] | undefined> {
  const statusFile = upath.join(repo.paths.cache, `changeset-status.${process.pid}.json`)
  fs.ensureDirSync(upath.dirname(statusFile))
  const { failed, all } = await runChangesetCli(['status', `--output=${statusFile}`], {
    reject: false,
    all: true,
  })
  if (failed) {
    return all.includes('no changesets were found') ? [] : undefined
  }
  try {
    const { releases } = fs.readJsonSync(statusFile) as {
      releases: { name: string; type: string; oldVersion: string; newVersion: string }[]
    }
    return releases
      .filter((release) => {
        return release.type !== 'none'
      })
      .map((r) => {
        return `  ${r.name}: ${r.oldVersion} -> ${r.newVersion} (${r.type})`
      })
  } finally {
    fs.removeSync(statusFile)
  }
}

/**
 * The value of a key in a .env file, as node reads the file (`util.parseEnv`): without its quotes, and of the last line
 * for the key. Undefined when the file or the key is not there, or the value is empty.
 */
function readEnvFileValue(filepath: string, key: string): string | undefined {
  return fs.existsSync(filepath) ? util.parseEnv(fs.readFileSync(filepath, 'utf8'))[key] || undefined : undefined
}
