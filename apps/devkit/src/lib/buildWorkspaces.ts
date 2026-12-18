import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import type { WorkspaceKind } from '@bemoje/monorepo/WorkspaceKind'
import type { WorkspaceLog } from './workspaceLog'
import type { WorkspaceTaskReport } from '@bemoje/monorepo/WorkspaceTaskReport'
import { formatRunSummary } from './formatRunSummary'

/** Why a build was left out. */
export type SkipReason = 'dist is current' | 'private' | 'version already on npm'

/** What became of the build of one workspace. */
export type BuildOutcome = { status: 'built' } | { status: 'skipped'; reason: SkipReason } | { status: 'failed' }

/** What every build of a run reads alike, read once for the run. */
export interface BuildContext {
  rootPackageJson: PackageJson
  /** What every build reads besides the workspaces (`getBuildSharedInputs`). */
  sharedInputs: string[]
  /** Build no matter what: not when private, but when dist is current or the version is on npm. */
  force: boolean
}

/** What builds one workspace: `buildLib` or `buildApp`. */
export type BuildWorkspace = (
  workspace: Workspace,
  context: BuildContext,
  log: WorkspaceLog
) => Promise<BuildOutcome>

/** What `yarn dk build` selects besides the workspaces it is given: every lib and app, every lib, every app. */
export interface BuildKindOptions {
  all?: boolean
  allLibs?: boolean
  allApps?: boolean
}

/**
 * The workspaces to build, in the order of `everyWorkspace`: those that were named, and every lib and app that the
 * options ask for.
 *
 * @throws {Error} If nothing is selected.
 */
export function selectBuilds(
  everyWorkspace: readonly Workspace[],
  named: readonly Workspace[],
  options: BuildKindOptions
): Workspace[] {
  const kinds = new Set<WorkspaceKind>()
  if (options.all || options.allLibs) {
    kinds.add('lib')
  }
  if (options.all || options.allApps) {
    kinds.add('app')
  }
  const selected = everyWorkspace.filter((ws) => {
    return named.includes(ws) || (ws.kind !== undefined && kinds.has(ws.kind))
  })
  if (!selected.length) {
    throw new Error('Nothing is selected to build: pass workspaces, or --all, --all-libs or --all-apps.')
  }
  return selected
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
