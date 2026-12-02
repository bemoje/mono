import type { Logger } from '@bemoje/node/createLogger'
import fs from 'fs-extra'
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
  const vitestConfigFilepath = upath.join(repoRoot, 'vitest.config.js')
  if (!fs.existsSync(vitestConfigFilepath)) {
    return fail(`Vitest config file not found at ${vitestConfigFilepath}`)
  }

  const coverageDirectory = fs
    .readFileSync(vitestConfigFilepath, 'utf8')
    .split('\n')
    .find((line) => line.includes('reportsDirectory:'))
    ?.match(/reportsDirectory:\s*["'`](.+?)["'`]/)?.[1]
    ?.trim()
  if (!coverageDirectory) {
    return fail(`Could not find reportsDirectory in Vitest config at ${vitestConfigFilepath}`)
  }

  // The directory is relative to the repo root, as vitest takes it
  const coverageSummaryJsonFilepath = upath.join(repoRoot, coverageDirectory, 'coverage-summary.json')
  if (!fs.existsSync(coverageSummaryJsonFilepath)) {
    return fail(`Coverage summary file not found at ${coverageSummaryJsonFilepath}`)
  }

  const coverageSummary: Record<string, CoverageEntry> = fs.readJsonSync(coverageSummaryJsonFilepath)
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
