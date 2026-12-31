import type { Looked } from './isReportStale'
import type { ReportDefinition } from '@bemoje/devkit/src/lib/report/ReportDefinition'
import { REPORTS } from '@bemoje/devkit/src/lib/report/REPORTS'
import type { RepoState } from '@bemoje/devkit/src/lib/report/RepoState'
import type { RunDevkit } from './runDevkit'
import type { RunGit } from '../git/runGit'
import type { SiteAskedReport } from '../server/siteReports'
import type { SiteReport } from '../server/siteReports'
import type { StoredReport } from '@bemoje/devkit/src/lib/report/StoredReport'
import { askReport } from './askReport'
import { devkitIn } from './runDevkit'
import { findRepoState } from './findRepoState'
import fs from 'node:fs'
import { isReportStale } from './isReportStale'
import path from 'node:path'
import { readStoredReport } from './readStoredReport'
import { reportLooker } from './reportLooker'
import { reportMaker } from './reportMaker'
import { requireReport } from './requireReport'
import { stateKeyOf } from './reportLooker'
import { storedReportPath } from '@bemoje/devkit/src/lib/report/storedReportPath'
import { withoutMachinePaths } from '@bemoje/devkit/src/repo/files/withoutMachinePaths'

/** The reports of one checkout, as the site asks for them. */
export type ReportDesk = {
  /** Every report with its state, as of the last look. Reads only. */
  readonly list: () => SiteReport[]
  /** @throws If it is no report that is stored, or not made yet. */
  readonly stored: (name: string) => StoredReport
  /** The Reports place is opened or still seen: starts making what is due. */
  readonly look: (seen: { readonly isOpened: boolean; readonly shown?: string; readonly now: number }) => void
  /** Makes these now, slow ones too; no names: every stored one. */
  readonly make: (names: readonly string[]) => void
  readonly ask: (name: string, input: string) => Promise<SiteAskedReport>
  /** Another text when a report landed, or a making started or ended. */
  readonly changeMark: () => string
}

const STORED_REPORTS = REPORTS.filter(({ kind }) => {
  return kind !== 'asked'
})

/** The reports of `checkout`, the one whose devkit makes them; told to make none, it only reads. */
export function reportDeskOf(
  checkout: string,
  how: {
    readonly run: RunGit
    readonly isMaking?: boolean
    readonly runDevkit?: RunDevkit
    readonly findState?: () => RepoState
  }
): ReportDesk {
  const isMaking = how.isMaking ?? true
  const runDevkit = isMaking ? (how.runDevkit ?? devkitIn(checkout)) : refuseToMake
  const looker = reportLooker(
    how.findState ??
      (() => {
        return findRepoState(checkout, how.run)
      })
  )
  const maker = reportMaker(runDevkit, (name, since) => {
    return (readStoredReport(checkout, name)?.madeAt ?? '') >= since
  })
  const currentStateKey = (): string => {
    const looked = looker.last()
    return looked ? stateKeyOf(looked.state) : ''
  }

  // Why the last making did not write it. Of one that is made by itself only
  // while the state is the one it was tried for: in another it is tried again
  function whyUnwritten({ name, kind }: ReportDefinition): string | undefined {
    const unwritten = maker.unwrittenOf(name)
    const isSaid = kind === 'slow' || unwritten?.stateKey === currentStateKey()
    return isSaid && unwritten ? withoutMachinePaths(unwritten.why, checkout) : undefined
  }

  // Whether a report is to be made by itself: one a making could not write is
  // not tried again for the same state
  function isDue(definition: ReportDefinition): boolean {
    if (definition.kind !== 'stored' || whyUnwritten(definition)) {
      return false
    }
    const stored = readStoredReport(checkout, definition.name)
    return !stored || isStaleAsLooked(definition, stored, looker.last())
  }

  function makeDue(definitions: readonly ReportDefinition[], { isNext }: { isNext: boolean }): void {
    const names = definitions.filter(isDue).map(({ name }) => {
      return name
    })
    queue({ names, stateKey: currentStateKey(), isNext })
  }

  function queue(job: Parameters<typeof maker.make>[0]): void {
    if (isMaking) {
      maker.make(job)
    }
  }

  function siteReport(definition: ReportDefinition): SiteReport {
    const { name } = definition
    const isStored = definition.kind !== 'asked'
    const stored = isStored ? readStoredReport(checkout, name) : undefined
    const unwritten = whyUnwritten(definition)
    const isBeingMade = maker.isBeingMade(name)
    return {
      ...definition,
      isMissing: isStored && !stored,
      isStale: stored !== undefined && isStaleAsLooked(definition, stored, looker.last()),
      isBeingMade,
      isFailed: !isBeingMade && (Boolean(unwritten) || Boolean(stored && 'error' in stored)),
      ...(stored ? { madeAt: stored.madeAt, tookMs: stored.tookMs } : {}),
      ...(unwritten ? { unwritten } : {}),
    }
  }

  return {
    list: () => {
      return REPORTS.map(siteReport)
    },
    stored: (name) => {
      if (requireReport(name).kind === 'asked') {
        throw new Error(`${name} is not stored: it is made with its input`)
      }
      const stored = readStoredReport(checkout, name)
      if (!stored) {
        throw new Error(`${name} is not made yet`)
      }
      return stored
    },
    look: ({ isOpened, shown, now }) => {
      const shownReport = shown === undefined ? undefined : requireReport(shown)
      const areAllWanted = looker.look({ isOpened, now })
      // The shown one first, as a making of its own: it is there in a few
      // seconds, the others take longer
      if (shownReport) {
        makeDue([shownReport], { isNext: true })
      }
      if (areAllWanted) {
        makeDue(STORED_REPORTS, { isNext: false })
      }
    },
    make: (names) => {
      const wanted = names.length
        ? names.map(requireMakeable)
        : STORED_REPORTS.filter(({ kind }) => {
            return kind === 'stored'
          }).map(({ name }) => {
            return name
          })
      queue({ names: wanted, stateKey: currentStateKey(), isNext: names.length > 0 })
    },
    ask: (name, input) => {
      return askReport(checkout, { name, input }, runDevkit)
    },
    changeMark: () => {
      const files = STORED_REPORTS.map(({ name }) => {
        const stats = fs.statSync(path.join(checkout, storedReportPath(name)), { throwIfNoEntry: false })
        return `${stats?.mtimeMs}:${stats?.size}`
      })
      return [maker.revision(), ...files].join(' ')
    },
  }
}

function refuseToMake(): ReturnType<RunDevkit> {
  return Promise.reject(new Error('this server makes no reports'))
}

function isStaleAsLooked(definition: ReportDefinition, stored: StoredReport, looked: Looked | undefined): boolean {
  return looked !== undefined && isReportStale(definition, stored, looked)
}

function requireMakeable(name: string): string {
  if (requireReport(name).kind === 'asked') {
    throw new Error(`${name} is not stored: it is made with its input`)
  }
  return name
}
