import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { it } from 'vitest'
import os from 'node:os'
import pathe from 'pathe'

describe(getCoverageSummaryFilepath.name, () => {
  const root = pathe.normalize(fs.mkdtempSync(pathe.join(os.tmpdir(), 'coverage-summary-')))
  const config = pathe.join(root, 'vitest.config.js')
  afterAll(() => fs.removeSync(root))

  it('should give the summary in the folder that vitest.config.js names for the report', () => {
    fs.outputFileSync(config, '  coverage: {\n    reportsDirectory: `.dist/coverage`,\n  },\n')
    expect(getCoverageSummaryFilepath(root)).toBe(pathe.join(root, '.dist/coverage/coverage-summary.json'))
    fs.outputFileSync(config, "reportsDirectory: 'reports/cov',\n")
    expect(getCoverageSummaryFilepath(root)).toBe(pathe.join(root, 'reports/cov/coverage-summary.json'))
  })

  it("should read the folder from the repo's own vitest.config.js", () => {
    fs.copyFileSync(pathe.join(import.meta.dirname, '../../../../vitest.config.js'), config)
    expect(getCoverageSummaryFilepath(root)).toBe(pathe.join(root, '.dist/coverage/coverage-summary.json'))
  })

  it('should fail when the config names no folder, or is not there', () => {
    fs.outputFileSync(config, 'no directory here\n')
    expect(() => getCoverageSummaryFilepath(root)).toThrow(
      `Could not find reportsDirectory in Vitest config at ${config}`
    )
    fs.removeSync(config)
    expect(() => getCoverageSummaryFilepath(root)).toThrow(`Vitest config file not found at ${config}`)
  })
})
