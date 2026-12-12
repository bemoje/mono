import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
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
 * Prints each file that the last coverage run did not cover in full, as a path from the repo root: the check of the
 * task `coverage`.
 *
 * @param log - Where it prints: its `log` and `error`.
 * @throws {CheckFailedError} When the config (vitest.config.ts) or the coverage summary is missing, or a file is not
 * covered in full. It has printed the reason by then.
 */
export async function checkCoverage(log: ConsoleLike): Promise<void> {
  const fail = (message: string, error = message): never => {
    log.error(message)
    throw new CheckFailedError(error)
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
  const result = Object.entries(coverageSummary)
    .filter(([filepath]) => {
      return filepath !== 'total'
    })
    .filter(([_, metrics]) => {
      return metrics.lines.total > 0
    })
    .filter(([_, metrics]) => {
      return Object.values(metrics).some((metric) => {
        return metric.pct < 100 && metric.total > 0
      })
    })
    // A path from the repo root, also where the summary names the drive letter in another case than the root has
    .map(([filepath]) => {
      return upath.relative(repoRoot, upath.toUnix(filepath))
    })

  result.forEach((filepath) => {
    log.log(filepath)
  })

  if (result.length > 0) {
    fail(
      `\nError: ${result.length} files with missing coverage found.`,
      `${result.length} files with missing coverage found.`
    )
  }
}
