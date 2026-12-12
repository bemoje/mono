// @reads vitest.config.ts

import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getCoverageSummaryFilepath } from '../lib/getCoverageSummaryFilepath'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(getCoverageSummaryFilepath.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'coverage-summary-')))
  const config = upath.join(root, 'vitest.config.ts')
  const jsConfig = upath.join(root, 'vitest.config.js')
  afterAll(() => {
    return fs.removeSync(root)
  })

  it('should give the summary in the folder that vitest.config.ts names for the report', () => {
    fs.outputFileSync(config, '  coverage: {\n    reportsDirectory: `.dist/coverage`,\n  },\n')
    expect(getCoverageSummaryFilepath(root)).toBe(upath.join(root, '.dist/coverage/coverage-summary.json'))
    fs.outputFileSync(config, "reportsDirectory: 'reports/cov',\n")
    expect(getCoverageSummaryFilepath(root)).toBe(upath.join(root, 'reports/cov/coverage-summary.json'))
  })

  it("should read the folder from the repo's own vitest.config.ts", () => {
    fs.copyFileSync(upath.join(import.meta.dirname, '../../../../vitest.config.ts'), config)
    expect(getCoverageSummaryFilepath(root)).toBe(upath.join(root, '.dist/coverage/coverage-summary.json'))
  })

  it('should read the config that vitest would take: vitest.config.ts before vitest.config.js, and a .js alone', () => {
    fs.outputFileSync(config, "reportsDirectory: 'from-ts',\n")
    fs.outputFileSync(jsConfig, "reportsDirectory: 'from-js',\n")
    expect(getCoverageSummaryFilepath(root)).toBe(upath.join(root, 'from-ts/coverage-summary.json'))
    fs.removeSync(config)
    expect(getCoverageSummaryFilepath(root)).toBe(upath.join(root, 'from-js/coverage-summary.json'))
    fs.removeSync(jsConfig)
  })

  it('should fail when the config names no folder, or is not there', () => {
    fs.outputFileSync(config, 'no directory here\n')
    expect(() => {
      return getCoverageSummaryFilepath(root)
    }).toThrow(`Could not find reportsDirectory in Vitest config at ${config}`)
    fs.removeSync(config)
    expect(() => {
      return getCoverageSummaryFilepath(root)
    }).toThrow(`Vitest config file not found at ${root}/vitest.config.{ts,mts,cts,js,mjs,cjs}`)
  })
})
