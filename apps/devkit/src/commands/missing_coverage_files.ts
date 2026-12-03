import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/createLogger'
import { checkFailureToExitCode } from '../lib/checkFailureToExitCode'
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
 * The command `missing-coverage-files`: `checkCoverage`, and exit code 1 when it fails. Nothing more is printed for a
 * failure than `checkCoverage` has printed.
 */
export async function missingCoverageFilesAction(opts: { check?: boolean }, { logger }: { logger: Logger }) {
  await checkFailureToExitCode(() => checkCoverage(opts, logger))
}

/**
 * Prints each file that the last coverage run did not cover in full, as a path from the repo root. It sets no exit
 * code.
 *
 * @param opts - With `check`, it throws when there is such a file.
 * @param log - Where it prints: its `log` and `error`.
 * @throws {CheckFailedError} When the config (vitest.config.ts) or the coverage summary is missing, with or without
 * `check`, or, with `check`, when a file is not covered in full. It has printed the reason by then.
 */
export async function checkCoverage(opts: { check?: boolean }, log: Logger): Promise<void> {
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
    .filter(([filepath]) => filepath !== 'total')
    .filter(([_, metrics]) => metrics.lines.total > 0)
    .filter(([_, metrics]) => Object.values(metrics).some((metric) => metric.pct < 100 && metric.total > 0))
    // A path from the repo root, also where the summary names the drive letter in another case than the root has
    .map(([filepath]) => upath.relative(repoRoot, upath.toUnix(filepath)))

  result.forEach((filepath) => {
    log.log(filepath)
  })

  if (opts.check && result.length > 0) {
    fail(
      `\nError: ${result.length} files with missing coverage found.`,
      `${result.length} files with missing coverage found.`
    )
  }
}
