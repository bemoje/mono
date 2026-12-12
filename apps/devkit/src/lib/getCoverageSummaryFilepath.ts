import { JS_EXTENSIONS } from '@bemoje/monorepo/JS_EXTENSIONS'
import { TS_EXTENSIONS } from '@bemoje/monorepo/TS_EXTENSIONS'
import { braceOfExtnames } from '@bemoje/monorepo/braceOfExtnames'
import fs from 'node:fs'
import upath from 'upath'

/** The extnames of vitest.config in the repo root, in the order vitest itself looks for them: no tsx or jsx. */
const VITEST_CONFIG_EXTENSIONS = [...TS_EXTENSIONS, ...JS_EXTENSIONS].filter((extname) => {
  return !extname.endsWith('x')
})

/**
 * The coverage-summary.json that a run with coverage writes: in the folder that the vitest config in the repo root
 * (vitest.config.ts, or .js etc., the first that vitest would take) names for the report (`reportsDirectory`), which is
 * a path from the repo root, as vitest takes it. This is the one place that knows where the report is. Whether the
 * file is there is for the caller to see.
 *
 * @throws {Error} If there is no vitest config, or it names no reportsDirectory.
 */
export function getCoverageSummaryFilepath(repoRoot: string): string {
  const vitestConfigFilepath = VITEST_CONFIG_EXTENSIONS.map((ext) => {
    return upath.join(repoRoot, `vitest.config${ext}`)
  }).find((filepath) => {
    return fs.existsSync(filepath)
  })
  if (!vitestConfigFilepath) {
    const tried = upath.join(repoRoot, `vitest.config.${braceOfExtnames(VITEST_CONFIG_EXTENSIONS)}`)
    throw new Error(`Vitest config file not found at ${tried}`)
  }
  const reportsDirectory = fs
    .readFileSync(vitestConfigFilepath, 'utf8')
    .split('\n')
    .find((line) => {
      return line.includes('reportsDirectory:')
    })
    ?.match(/reportsDirectory:\s*["'`](.+?)["'`]/)?.[1]
    ?.trim()
  if (!reportsDirectory) {
    throw new Error(`Could not find reportsDirectory in Vitest config at ${vitestConfigFilepath}`)
  }
  return upath.join(repoRoot, reportsDirectory, 'coverage-summary.json')
}
