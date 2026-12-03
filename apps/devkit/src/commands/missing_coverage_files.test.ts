// @reads vitest.config.ts

import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/createLogger'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { checkCoverage } from './missing_coverage_files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { missingCoverageFilesAction } from './missing_coverage_files'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

const metric = (pct: number) => {
  return { pct, total: 10, covered: pct / 10, skipped: 0 }
}
const entry = (pct: number) => {
  return {
    lines: metric(pct),
    statements: metric(pct),
    functions: metric(100),
    branches: metric(100),
  }
}

describe(missingCoverageFilesAction.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'missing-coverage-')))
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  vi.mocked(getRepoRootDirpath).mockReturnValue(root)
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })

  it('should name each file with missing coverage from the repo root, whatever the case of the drive letter', async () => {
    fs.outputFileSync(upath.join(root, 'vitest.config.ts'), 'reportsDirectory: `.dist/coverage`,\n')
    // The summary names the files with a drive letter of the other case, and backslashes
    const swapCase = (path: string) =>
      path.replace(/^[a-z]/i, (letter) =>
        letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase()
      )
    fs.outputJsonSync(upath.join(root, '.dist/coverage/coverage-summary.json'), {
      total: entry(50),
      [swapCase(upath.join(root, 'libs/a/src/half.ts')).replaceAll('/', '\\')]: entry(50),
      [upath.join(root, 'libs/a/src/whole.ts')]: entry(100),
    })
    await missingCoverageFilesAction({ check: true }, { logger })
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
    expect(logger.log).toHaveBeenCalledTimes(1)
    expect(process.exitCode).toBe(1)
  })

  it("should read the folder of the report from the repo's own vitest.config.ts", async () => {
    const repoVitestConfig = upath.join(import.meta.dirname, '../../../../vitest.config.ts')
    fs.copyFileSync(repoVitestConfig, upath.join(root, 'vitest.config.ts'))
    fs.outputJsonSync(upath.join(root, '.dist/coverage/coverage-summary.json'), {
      total: entry(50),
      [upath.join(root, 'libs/a/src/half.ts')]: entry(50),
    })
    await missingCoverageFilesAction({}, { logger })
    expect(logger.error).not.toHaveBeenCalled()
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
  })

  it('should fail without exiting the process when the config or the summary is missing', async () => {
    const exit = vi.spyOn(process, 'exit')
    fs.removeSync(upath.join(root, '.dist'))
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    fs.outputFileSync(upath.join(root, 'vitest.config.ts'), 'no directory here\n')
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    fs.removeSync(upath.join(root, 'vitest.config.ts'))
    await missingCoverageFilesAction({}, { logger })
    expect(process.exitCode).toBe(1)
    expect(exit).not.toHaveBeenCalled()
    exit.mockRestore()
    fs.removeSync(root)
  })
})

describe(checkCoverage.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'check-coverage-')))
  const summary = upath.join(root, '.dist/coverage/coverage-summary.json')
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  beforeEach(() => {
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    fs.emptyDirSync(root)
    fs.outputFileSync(upath.join(root, 'vitest.config.ts'), 'reportsDirectory: `.dist/coverage`,\n')
    fs.outputJsonSync(summary, {
      total: entry(50),
      [upath.join(root, 'libs/a/src/half.ts')]: entry(50),
      [upath.join(root, 'libs/a/src/whole.ts')]: entry(100),
    })
  })
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })
  afterAll(() => fs.removeSync(root))

  it('should throw with check when files are listed, after it has printed them, and leave the exit code alone', async () => {
    const result = checkCoverage({ check: true }, logger)
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toMatchObject({ message: '1 files with missing coverage found.' })
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
    expect(logger.error).toHaveBeenCalledWith('\nError: 1 files with missing coverage found.')
    expect(process.exitCode).toBeUndefined()
  })

  it('should only print the files without check', async () => {
    await expect(checkCoverage({}, logger)).resolves.toBeUndefined()
    expect(logger.log).toHaveBeenCalledWith('libs/a/src/half.ts')
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('should resolve with check when every file is covered in full', async () => {
    fs.outputJsonSync(summary, { total: entry(100), [upath.join(root, 'libs/a/src/whole.ts')]: entry(100) })
    await expect(checkCoverage({ check: true }, logger)).resolves.toBeUndefined()
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should throw with check when the config is missing, or names no folder, and print the reason', async () => {
    fs.removeSync(upath.join(root, 'vitest.config.ts'))
    await expect(checkCoverage({ check: true }, logger)).rejects.toThrow(CheckFailedError)
    await expect(checkCoverage({ check: true }, logger)).rejects.toThrow(/Vitest config file not found at /)
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Vitest config file not found at '))
    fs.outputFileSync(upath.join(root, 'vitest.config.ts'), 'no directory here\n')
    await expect(checkCoverage({ check: true }, logger)).rejects.toThrow(/Could not find reportsDirectory/)
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw with check when the summary is missing', async () => {
    fs.removeSync(upath.join(root, '.dist'))
    await expect(checkCoverage({ check: true }, logger)).rejects.toThrow(CheckFailedError)
    await expect(checkCoverage({ check: true }, logger)).rejects.toThrow(
      `Coverage summary file not found at ${summary}`
    )
    expect(logger.error).toHaveBeenCalledWith(`Coverage summary file not found at ${summary}`)
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw on a missing config or summary also without check, as it always did', async () => {
    fs.removeSync(upath.join(root, '.dist'))
    await expect(checkCoverage({}, logger)).rejects.toThrow(CheckFailedError)
    fs.removeSync(upath.join(root, 'vitest.config.ts'))
    await expect(checkCoverage({}, logger)).rejects.toThrow(CheckFailedError)
  })

  it('should have the action print the same lines and set the exit code to 1, throwing nothing', async () => {
    await expect(missingCoverageFilesAction({ check: true }, { logger })).resolves.toBeUndefined()
    expect(vi.mocked(logger.log).mock.calls).toEqual([['libs/a/src/half.ts']])
    expect(vi.mocked(logger.error).mock.calls).toEqual([['\nError: 1 files with missing coverage found.']])
    expect(process.exitCode).toBe(1)
    process.exitCode = undefined
    fs.removeSync(upath.join(root, '.dist'))
    vi.clearAllMocks()
    await expect(missingCoverageFilesAction({ check: true }, { logger })).resolves.toBeUndefined()
    expect(vi.mocked(logger.error).mock.calls).toEqual([[`Coverage summary file not found at ${summary}`]])
    expect(process.exitCode).toBe(1)
  })

  it('should have the action throw on an error that is not a failed check', async () => {
    fs.outputFileSync(summary, 'not json')
    await expect(missingCoverageFilesAction({ check: true }, { logger })).rejects.toThrow()
    expect(process.exitCode).toBeUndefined()
  })
})
