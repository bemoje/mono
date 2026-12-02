import fs from 'node:fs'
import pathe from 'pathe'

/**
 * The coverage-summary.json that a run with coverage writes: in the folder that vitest.config.js in the repo root names
 * for the report (`reportsDirectory`), which is a path from the repo root, as vitest takes it. This is the one place
 * that knows where the report is. Whether the file is there is for the caller to see.
 *
 * @throws {Error} If there is no vitest.config.js, or it names no reportsDirectory.
 */
export function getCoverageSummaryFilepath(repoRoot: string): string {
  const vitestConfigFilepath = pathe.join(repoRoot, 'vitest.config.js')
  if (!fs.existsSync(vitestConfigFilepath)) {
    throw new Error(`Vitest config file not found at ${vitestConfigFilepath}`)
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
  return pathe.join(repoRoot, reportsDirectory, 'coverage-summary.json')
}
