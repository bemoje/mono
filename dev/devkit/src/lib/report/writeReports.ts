import type { ReportContent } from './ReportContent'
import type { ReportDefinition } from './ReportDefinition'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { StoredReport } from './StoredReport'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { makeReport } from './makeReport'
import { readRepoState } from './readRepoState'
import { storedReportPath } from './storedReportPath'
import { stripVTControlCharacters } from 'node:util'
import { toError } from '@bemoje/fn/toError'
import { withoutMachinePaths } from '../../repo/files/withoutMachinePaths'
import { writeStoredReport } from './writeStoredReport'

/**
 * Makes the reports one after another and stores each as it is made. One that fails is stored as its error, and the
 * others are still made.
 *
 * @returns The names of those that failed.
 * @throws If the state of the repo is not known, or a file cannot be written.
 */
export async function writeReports(
  reports: readonly ReportDefinition[],
  logger: RunContext['logger']
): Promise<string[]> {
  const root = getRepoRootDirpath()
  const state = await readRepoState(root)
  const failed: string[] = []
  for (const { name, title } of reports) {
    const madeAt = new Date().toISOString()
    const started = performance.now()
    const content = await makeContentOrError(name, logger)
    const tookMs = Math.round(performance.now() - started)
    const report = withoutMachinePathsIn({ name, title, madeAt, tookMs, ...state, ...content }, root)
    await writeStoredReport(root, report)
    if ('error' in report) {
      logger.error(`${name}: ${report.error}`)
      failed.push(name)
    } else {
      logger.log(`${storedReportPath(name)} ${(tookMs / 1000).toFixed(1)} s`)
    }
  }
  return failed
}

async function makeContentOrError(
  name: string,
  logger: RunContext['logger']
): Promise<ReportContent | { error: string }> {
  // Every error is taken: whatever makes one report fail, its file says it
  try {
    return await makeReport(name, logger)
  } catch (error) {
    return { error: stripVTControlCharacters(toError(error).message) }
  }
}

// The site shows what the file holds, so every text in it is cleaned, at any
// depth
function withoutMachinePathsIn(report: StoredReport, root: string): StoredReport {
  return JSON.parse(JSON.stringify(report), (_key, value: unknown) => {
    return typeof value === 'string' ? withoutMachinePaths(value, root) : value
  })
}
