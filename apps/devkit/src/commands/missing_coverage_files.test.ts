import type { Logger } from '@bemoje/node/createLogger'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { missingCoverageFilesAction } from './missing_coverage_files'
import os from 'node:os'
import pathe from 'pathe'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn() }))

const metric = (pct: number) => ({ pct, total: 10, covered: pct / 10, skipped: 0 })
const entry = (pct: number) => ({
  lines: metric(pct),
  statements: metric(pct),
  functions: metric(100),
  branches: metric(100),
})

describe(missingCoverageFilesAction.name, () => {
  const root = pathe.normalize(fs.mkdtempSync(pathe.join(os.tmpdir(), 'missing-coverage-')))
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })

  it('should name each file with missing coverage from the repo root, whatever the case of the drive letter', async () => {
    fs.outputFileSync(pathe.join(root, 'vitest.config.js'), 'reportsDirectory: `.dist/coverage`,\n')
    // The summary names the files with a drive letter of the other case, and backslashes
    const swapCase = (path: string) =>
      path.replace(/^[a-z]/i, (letter) =>
        letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase()
      )
    fs.outputJsonSync(pathe.join(root, '.dist/coverage/coverage-summary.json'), {
      total: entry(50),
      [swapCase(pathe.join(root, 'libs/a/src/half.ts')).replaceAll('/', '\\')]: entry(50),
      [pathe.join(root, 'libs/a/src/whole.ts')]: entry(100),
    })
    await missingCoverageFilesAction({ check: true }, { logger })
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
    expect(logger.log).toHaveBeenCalledTimes(1)
    expect(process.exitCode).toBe(1)
  })

  it("should read the folder of the report from the repo's own vitest.config.js", async () => {
    const repoVitestConfig = pathe.join(import.meta.dirname, '../../../../vitest.config.js')
    fs.copyFileSync(repoVitestConfig, pathe.join(root, 'vitest.config.js'))
    fs.outputJsonSync(pathe.join(root, '.dist/coverage/coverage-summary.json'), {
      total: entry(50),
      [pathe.join(root, 'libs/a/src/half.ts')]: entry(50),
    })
    await missingCoverageFilesAction({}, { logger })
    expect(logger.error).not.toHaveBeenCalled()
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
  })

  it('should fail without exiting the process when the config or the summary is missing', async () => {
    const exit = vi.spyOn(process, 'exit')
    fs.removeSync(pathe.join(root, '.dist'))
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    fs.outputFileSync(pathe.join(root, 'vitest.config.js'), 'no directory here\n')
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    fs.removeSync(pathe.join(root, 'vitest.config.js'))
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    expect(exit).not.toHaveBeenCalled()
    exit.mockRestore()
    fs.removeSync(root)
  })
})
