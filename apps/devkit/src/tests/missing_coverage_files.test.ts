import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { checkCoverage } from '../commands/missing_coverage_files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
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

describe(checkCoverage.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'check-coverage-')))
  const summary = upath.join(root, '.dist/coverage/coverage-summary.json')
  const logger = { log: vi.fn(), error: vi.fn() } as unknown as Logger
  beforeEach(() => {
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    fs.emptyDirSync(root)
    fs.outputJsonSync(summary, {
      total: entry(50),
      [upath.join(root, 'libs/a/src/half.ts')]: entry(50),
      [upath.join(root, 'libs/a/src/whole.ts')]: entry(100),
    })
  })
  afterEach(() => {
    return vi.clearAllMocks()
  })
  afterAll(() => {
    return fs.removeSync(root)
  })

  it('should throw when files are listed, after it has printed them, and leave the exit code alone', async () => {
    const result = checkCoverage(logger)
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toMatchObject({ message: '1 files with missing coverage found.' })
    expect(vi.mocked(logger.log).mock.calls).toEqual([['libs/a/src/half.ts']])
    expect(logger.error).toHaveBeenCalledWith('\nError: 1 files with missing coverage found.')
    expect(process.exitCode).toBeUndefined()
  })

  it('should name each file with missing coverage from the repo root, whatever the case of the drive letter', async () => {
    // The summary names the files with a drive letter of the other case, and backslashes
    const swapCase = (path: string) => {
      return path.replace(/^[a-z]/i, (letter) => {
        return letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase()
      })
    }
    fs.outputJsonSync(summary, {
      total: entry(50),
      [swapCase(upath.join(root, 'libs/a/src/half.ts')).replaceAll('/', '\\')]: entry(50),
      [upath.join(root, 'libs/a/src/whole.ts')]: entry(100),
    })
    await expect(checkCoverage(logger)).rejects.toThrow(CheckFailedError)
    expect(vi.mocked(logger.log).mock.calls).toEqual([['libs/a/src/half.ts']])
  })

  it('should resolve when every file is covered in full', async () => {
    fs.outputJsonSync(summary, { total: entry(100), [upath.join(root, 'libs/a/src/whole.ts')]: entry(100) })
    await expect(checkCoverage(logger)).resolves.toBeUndefined()
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should throw when the summary is missing, and print the reason', async () => {
    fs.removeSync(upath.join(root, '.dist'))
    await expect(checkCoverage(logger)).rejects.toThrow(CheckFailedError)
    await expect(checkCoverage(logger)).rejects.toThrow(`Coverage summary file not found at ${summary}`)
    expect(logger.error).toHaveBeenCalledWith(`Coverage summary file not found at ${summary}`)
  })
})
