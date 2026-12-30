import { CheckFailedError } from '../../../src/lib/CheckFailedError'
import { afterEach } from 'vitest'
import { checkTestsRan } from '../../../src/lib/test/checkTestsRan'
import { describe } from 'vitest'
import { expandGlobs } from '../../../src/repo/files/expandGlobs'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../../src/repo/config/loadRepoGlobs'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readFile: vi.fn() } }
})
vi.mock('../../../src/repo/files/expandGlobs', () => {
  return { expandGlobs: vi.fn() }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: vi.fn(() => {
      return 'C:/repo'
    }),
  }
})
vi.mock('../../../src/repo/config/loadRepoGlobs', () => {
  return { loadRepoGlobs: vi.fn() }
})

const reportOf = (...files: string[]) => {
  return JSON.stringify({
    testResults: files.map((name) => {
      return { name: `C:/repo/${name}`, status: 'passed' }
    }),
  })
}

describe(checkTestsRan.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should pass, silently, when the report lists every file that was to run', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(reportOf('a.test.ts', 'b.test.ts') as never)
    await expect(checkTestsRan('report.json', ['a.test.ts', 'b.test.ts'])).resolves.toBeUndefined()
  })

  it('should pass when vitest ran more files than were selected, as it does for a directory', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(reportOf('src/a.test.ts', 'src/b.test.ts') as never)
    await expect(checkTestsRan('report.json', ['src/a.test.ts'])).resolves.toBeUndefined()
  })

  it('should fail and name a file that the report does not list', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(reportOf('a.test.ts') as never)
    const failure = checkTestsRan('report.json', ['a.test.ts', 'b.test.ts'])
    await expect(failure).rejects.toThrow(CheckFailedError)
    await expect(failure).rejects.toThrow(
      '1 test files that were to run are not in the report of vitest: b.test.ts.'
    )
  })

  it('should name ten files at most, and say how many more', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(reportOf() as never)
    const files = Array.from({ length: 12 }, (_, i) => {
      return `f${i}.test.ts`
    })
    await expect(checkTestsRan('report.json', files)).rejects.toThrow(
      `12 test files that were to run are not in the report of vitest: ${files.slice(0, 10).join(', ')} and 2 more.`
    )
  })

  it('should check every test file of the repo when none is named', async () => {
    vi.mocked(loadRepoGlobs).mockResolvedValue({ tests: { files: ['**/*.test.ts'] } } as never)
    vi.mocked(expandGlobs).mockResolvedValue(['a.test.ts', 'b.test.ts'])
    vi.mocked(fs.readFile).mockResolvedValue(reportOf('a.test.ts') as never)
    await expect(checkTestsRan('report.json', undefined)).rejects.toThrow(
      'not in the report of vitest: b.test.ts.'
    )
    expect(expandGlobs).toHaveBeenCalledWith(['**/*.test.ts'], { root: getRepoRootDirpath() })
    vi.mocked(fs.readFile).mockResolvedValue(reportOf('a.test.ts', 'b.test.ts') as never)
    await expect(checkTestsRan('report.json', undefined)).resolves.toBeUndefined()
  })

  it('should fail, as the check could not be made, when the report is missing', async () => {
    vi.mocked(fs.readFile).mockRejectedValue(new Error('ENOENT: no such file'))
    await expect(checkTestsRan('report.json', ['a.test.ts'])).rejects.toThrow(
      'could not be made: the report of vitest (report.json) is not usable: ENOENT: no such file'
    )
  })

  it('should fail, as the check could not be made, when the report is no report', async () => {
    vi.mocked(fs.readFile).mockResolvedValue('{"numTotalTests":1}' as never)
    await expect(checkTestsRan('report.json', ['a.test.ts'])).rejects.toThrow('has no list of test files')
    vi.mocked(fs.readFile).mockResolvedValue('not json' as never)
    await expect(checkTestsRan('report.json', ['a.test.ts'])).rejects.toThrow('could not be made')
  })
})
