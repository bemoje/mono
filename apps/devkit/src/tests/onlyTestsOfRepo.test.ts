import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onlyTestsOfRepo } from '../lib/test/onlyTestsOfRepo'
import { testFilesOfRepo } from '../lib/test/testFilesOfRepo'
import { vi } from 'vitest'

vi.mock('../lib/test/testFilesOfRepo', () => {
  return { testFilesOfRepo: vi.fn() }
})

describe(onlyTestsOfRepo.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should keep the tests of the repo and drop the playground, the ignored and the deleted ones, in order', async () => {
    vi.mocked(testFilesOfRepo).mockResolvedValue(['libs/a/src/tests/a.test.ts', 'libs/b/src/tests/b.test.ts'])
    const selected = [
      'apps/playground/src/tasks/tests/plan.test.ts',
      'libs/b/src/tests/b.test.ts',
      'ignored/x.test.ts',
      'libs/a/src/tests/a.test.ts',
      'libs/a/src/tests/deleted.test.ts',
    ]
    await expect(onlyTestsOfRepo(selected)).resolves.toEqual([
      'libs/b/src/tests/b.test.ts',
      'libs/a/src/tests/a.test.ts',
    ])
  })

  it('should give nothing for nothing', async () => {
    vi.mocked(testFilesOfRepo).mockResolvedValue(['a.test.ts'])
    await expect(onlyTestsOfRepo([])).resolves.toEqual([])
  })
})
