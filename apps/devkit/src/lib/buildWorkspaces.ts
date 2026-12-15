import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { PackageJson } from '@bemoje/types/PackageJson'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import type { WorkspaceLog } from './workspaceLog'
import type { WorkspaceTaskReport } from '@bemoje/monorepo/WorkspaceTaskReport'
import colors from 'ansi-colors'
import { createWorkspaceLog } from './workspaceLog'
import { formatRunSummary } from './formatRunSummary'
import fs from 'fs-extra'
import { getBuildSharedInputs } from './getBuildSharedInputs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { runWorkspaceTasks } from '@bemoje/monorepo/runWorkspaceTasks'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import upath from 'upath'

/** Why a build was left out. */
export type SkipReason = 'dist is current' | 'private' | 'version already on npm'

/** What became of the build of one workspace. */
export type BuildOutcome = { status: 'built' } | { status: 'skipped'; reason: SkipReason } | { status: 'failed' }

/** What every build of a run reads alike, read once for the run. */
export interface BuildContext {
  rootDirpath: string
  rootPackageJson: PackageJson
  workspaces: Workspace[]
  /** What every build reads besides the workspaces (`getBuildSharedInputs`). */
  sharedInputs: string[]
  /** Build no matter what: not when private, but when dist is current or the version is on npm. */
  force: boolean
}

/** What builds one workspace of a kind: `build-lib` or `build-app`. */
export type BuildWorkspace = (
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
) => Promise<BuildOutcome>

/** The options of `build-lib` and `build-app`. */
export interface BuildWorkspacesOptions {
  force?: boolean
  concurrency?: string
}

// The command that builds each kind of workspace, and the word for more than one: the name of its folder
const KINDS: Record<WorkspaceKind, { command: string; plural: string }> = {
  lib: { command: 'build-lib', plural: WorkspaceKind.lib },
  app: { command: 'build-app', plural: WorkspaceKind.app },
}

/**
 * Checks that every selected workspace is of the kind that the command builds, before anything is built.
 *
 * @throws {Error} If one is not: the message says which command builds it.
 */
export function checkBuildSelection(kind: WorkspaceKind, selected: Workspace[]): void {
  const problems = selected
    .filter((ws) => {
      return ws.kind !== kind
    })
    .map((ws) => {
      const other = ws.kind
      return other
        ? `${ws.path} is not ${kind === 'app' ? 'an app' : 'a lib'}: build it with yarn dk ${KINDS[other].command} ${upath.basename(ws.path)}`
        : `${ws.path} is neither a lib nor an app: it is not built`
    })
  if (problems.length) {
    throw new Error(problems.join('\n'))
  }
}

/** The number of builds at a time that `--concurrency` asks for: a whole number from 1. */
export function parseConcurrency(value: string | undefined): number {
  const concurrency = Number(value ?? 10)
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new Error(`--concurrency has to be a whole number from 1, not "${value}"`)
  }
  return concurrency
}

/** The summary at the end of a build run: built, skipped by why, failed, each with the names. */
export function summarizeBuilds(reports: WorkspaceTaskReport<BuildOutcome>[]): string[] {
  const names = (keep: (report: WorkspaceTaskReport<BuildOutcome>) => boolean) => {
    return reports.filter(keep).map((report) => {
      return report.workspace.name
    })
  }
  const outcome = (report: WorkspaceTaskReport<BuildOutcome>) => {
    return report.state === 'done' ? report.result : undefined
  }
  return formatRunSummary([
    [
      'built',
      names((report) => {
        return outcome(report)?.status === 'built'
      }),
    ],
    ...(['dist is current', 'private', 'version already on npm'] as const).map((reason): [string, string[]] => {
      return [
        `skipped, ${reason}`,
        names((report) => {
          const result = outcome(report)
          return result?.status === 'skipped' && result.reason === reason
        }),
      ]
    }),
    [
      'failed',
      names((report) => {
        return report.state === 'failed'
      }),
    ],
    [
      'not started',
      names((report) => {
        return report.state === 'not started'
      }),
    ],
  ])
}

/**
 * Builds the selected workspaces of a kind in this process, up to `--concurrency` at a time (10), in no particular
 * order: a build reads the workspaces it depends on from their source, not from their dist. One that fails does not
 * stop the others. Each line that a build prints has the workspace's name in front, and a summary ends the run. The
 * process exits with 1 when a build failed, or when the selection is not right, and then nothing is built.
 */
// eslint-disable-next-line @typescript-eslint/max-params
export async function buildWorkspacesAction(
  kind: WorkspaceKind,
  selectors: string[],
  opts: BuildWorkspacesOptions,
  build: BuildWorkspace,
  { logger }: { logger: ConsoleLike }
): Promise<void> {
  const rootDirpath = getRepoRootDirpath()
  const workspaces = getWorkspaces(rootDirpath)
  let selected: Workspace[]
  let concurrency: number
  try {
    concurrency = parseConcurrency(opts.concurrency)
    selected = selectWorkspaces(selectors, workspaces)
    checkBuildSelection(kind, selected)
  } catch (error) {
    logger.error(colors.red((error as Error).message))
    process.exitCode = 1
    return
  }

  const context: BuildContext = {
    rootDirpath,
    rootPackageJson: fs.readJsonSync(upath.join(rootDirpath, RepoRootFile.packageJson)),
    workspaces,
    sharedInputs: getBuildSharedInputs(rootDirpath),
    force: !!opts.force,
  }
  logger.log(
    `Building ${selected.length} ${selected.length === 1 ? kind : KINDS[kind].plural}, up to ${concurrency} at a time`
  )
  const reports = await runWorkspaceTasks(
    selected,
    async (workspace) => {
      const log = createWorkspaceLog(workspace.name, logger)
      try {
        return await build(workspace, context, log)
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
