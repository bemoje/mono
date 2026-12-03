import fs from 'node:fs'
import upath from 'upath'

/** The extensions of vitest.config in the repo root, in the order vitest itself looks for them. */
const VITEST_CONFIG_EXTENSIONS = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs']

/**
 * The coverage-summary.json that a run with coverage writes: in the folder that the vitest config in the repo root
 * (vitest.config.ts, or .js etc., the first that vitest would take) names for the report (`reportsDirectory`), which is
 * a path from the repo root, as vitest takes it. This is the one place that knows where the report is. Whether the
 * file is there is for the caller to see.
 *
 * @throws {Error} If there is no vitest config, or it names no reportsDirectory.
 */
export function getCoverageSummaryFilepath(repoRoot: string): string {
  const vitestConfigFilepath = VITEST_CONFIG_EXTENSIONS.map((ext) =>
    upath.join(repoRoot, `vitest.config.${ext}`)
  ).find((filepath) => fs.existsSync(filepath))
  if (!vitestConfigFilepath) {
    const tried = upath.join(repoRoot, `vitest.config.{${VITEST_CONFIG_EXTENSIONS.join(',')}}`)
    throw new Error(`Vitest config file not found at ${tried}`)
  }
  const reportsDirectory = fs
    .readFileSync(vitestConfigFilepath, 'utf8')
    .split('\n')
    .find((line) => line.includes('reportsDirectory:'))
    ?.match(/reportsDirectory:\s*["'`](.+?)["'`]/)?.[1]
    ?.trim()
  if (!reportsDirectory) {
    throw new Error(`Could not find reportsDirectory in Vitest config at ${vitestConfigFilepath}`)
  }
  return upath.join(repoRoot, reportsDirectory, 'coverage-summary.json')
}
