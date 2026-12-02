import type { Logger } from '@bemoje/node/createLogger'
import fs from 'fs-extra'
import { getCoverageSummaryFilepath } from '../lib/getCoverageSummaryFilepath'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'

type CoverageMetric = { pct: number; total: number; covered: number; skipped: number }
type CoverageEntry = {
  lines: CoverageMetric
  statements: CoverageMetric
  functions: CoverageMetric
  branches: CoverageMetric
}

/**
 * Prints each file that the last coverage run did not cover in full, as a path from the repo root. With `check`, the
 * process exits with 1 when there is one. A missing config or summary is an error too.
 */
export async function missingCoverageFilesAction(opts: { check?: boolean }, { logger: log }: { logger: Logger }) {
  const fail = (message: string) => {
    log.error(message)
    process.exitCode = 1
  }
  const repoRoot = getRepoRootDirpath()
  let coverageSummaryJsonFilepath: string
  try {
    coverageSummaryJsonFilepath = getCoverageSummaryFilepath(repoRoot)
  } catch (error) {
    return fail((error as Error).message)
  }
  if (!fs.existsSync(coverageSummaryJsonFilepath)) {
    return fail(`Coverage summary file not found at ${coverageSummaryJsonFilepath}`)
  }

  const coverageSummary: Record<string, CoverageEntry> = fs.readJsonSync(coverageSummaryJsonFilepath)
  // TODO: upath --> pathe dependency swap.
  const result = Object.entries(coverageSummary)
    .filter(([filepath]) => filepath !== 'total')
    .filter(([_, metrics]) => metrics.lines.total > 0)
    .filter(([_, metrics]) => Object.values(metrics).some((metric) => metric.pct < 100 && metric.total > 0))
    // A path from the repo root, also where the summary names the drive letter in another case than the root has
    .map(([filepath]) => upath.relative(repoRoot, upath.toUnix(filepath)))

  result.forEach((filepath) => {
    log.log(filepath)
  })

  if (opts.check && result.length > 0) {
    fail(`\nError: ${result.length} files with missing coverage found.`)
  }
}
