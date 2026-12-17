import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { CheckFailedError } from '../lib/CheckFailedError'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { beforeEach } from 'vitest'
import { checkCoverage } from '../lib/checkCoverage'
import { createImportGraph } from '../lib/createImportGraph'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getChangedFilesSinceLastCommit } from '@bemoje/monorepo/getChangedFilesSinceLastCommit'
import { getChangedFilesSinceLastPush } from '@bemoje/monorepo/getChangedFilesSinceLastPush'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import os from 'node:os'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import upath from 'upath'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../commands/vitest'
import { vitestPrepublishAction } from '../commands/vitest'
import { vitestPrepushAction } from '../commands/vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})
vi.mock('@bemoje/monorepo/getChangedFilesSinceLastCommit', () => {
  return { getChangedFilesSinceLastCommit: vi.fn() }
})
vi.mock('@bemoje/monorepo/getChangedFilesSinceLastPush', () => {
  return { getChangedFilesSinceLastPush: vi.fn() }
})
vi.mock('../lib/repoGlobs', () => {
  return { loadRepoGlobs: vi.fn() }
})
vi.mock('../lib/createImportGraph', () => {
  return { createImportGraph: vi.fn() }
})
vi.mock('../lib/checkCoverage', () => {
  return { checkCoverage: vi.fn() }
})

const SELECTED_TESTS_ARGS = [
  '--config=vitest.config.ts',
  '--reporter=dot',
  '--cache',
  '--fs-module-cache',
  '--fs-module-cache-path',
  '.cache/vitest/modules',
  '--run',
]

/** a, b and c are tests of the files of the same name; every test also imports the config of the tests. */
const IMPORTS = new Map([
  ['libs/x/src/a.test.ts', ['libs/x/src/a.ts', 'vitest.config.ts']],
  ['libs/x/src/b.test.ts', ['libs/x/src/b.ts', 'libs/x/src/a.ts', 'vitest.config.ts']],
  ['libs/x/src/c.test.ts', ['vitest.config.ts']],
  ['libs/x/src/a.ts', []],
  ['libs/x/src/b.ts', []],
  ['vitest.config.ts', []],
])

describe('the vitest commands', () => {
  let root: string
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const ctx = { logger: logger as unknown as ConsoleLike }

  beforeAll(() => {
    root = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'vitest-commands-'))))
    for (const test of ['a', 'b', 'c']) {
      fs.outputFileSync(upath.join(root, `libs/x/src/${test}.test.ts`), '')
    }
  })
  afterAll(() => {
    return fs.removeSync(root)
  })
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(getRepoRootDirpath).mockReturnValue(root)
    vi.mocked(loadRepoGlobs).mockResolvedValue({ problems: [] } as never)
    vi.mocked(createImportGraph).mockResolvedValue(IMPORTS as never)
  })

  describe(vitestPrecommitAction.name, () => {
    it('should run vitest with the arguments as written on the tests that the changes since the last commit affect', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['libs/x/src/b.ts', 'README.md'])
      await vitestPrecommitAction(ctx)
      expect(createImportGraph).toHaveBeenCalledWith(root)
      expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
        'vitest',
        [...SELECTED_TESTS_ARGS, 'libs/x/src/b.test.ts'],
        { cwd: root, stdio: 'inherit' }
      )
    })

    it('should select the tests through the files that import a changed file', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['libs/x/src/a.ts'])
      await vitestPrecommitAction(ctx)
      expect(vi.mocked(runNpmBin).mock.lastCall![1]).toEqual([
        ...SELECTED_TESTS_ARGS,
        'libs/x/src/a.test.ts',
        'libs/x/src/b.test.ts',
      ])
    })

    it('should drop a deleted test from the tests and run none when none is left', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue([
        'libs/x/src/gone.test.ts',
        'libs/x/src/c.test.ts',
      ])
      await vitestPrecommitAction(ctx)
      expect(vi.mocked(runNpmBin).mock.lastCall![1]).toEqual([...SELECTED_TESTS_ARGS, 'libs/x/src/c.test.ts'])
      vi.mocked(runNpmBin).mockClear()
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['libs/x/src/gone.test.ts'])
      await vitestPrecommitAction(ctx)
      expect(runNpmBin).not.toHaveBeenCalled()
      expect(logger.log).toHaveBeenLastCalledWith('0 test files affected by changes since last commit')
    })

    it('should log how many test files are affected, and run none for a change no test depends on', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['libs/x/src/a.ts'])
      await vitestPrecommitAction(ctx)
      expect(logger.log).toHaveBeenCalledExactlyOnceWith('2 test files affected by changes since last commit')
      vi.mocked(runNpmBin).mockClear()
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['README.md'])
      await vitestPrecommitAction(ctx)
      expect(runNpmBin).not.toHaveBeenCalled()
    })

    it('should print each problem of the repo globs as a warning', async () => {
      vi.mocked(loadRepoGlobs).mockResolvedValue({ problems: [{ message: 'one' }, { message: 'two' }] } as never)
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue([])
      await vitestPrecommitAction(ctx)
      expect(loadRepoGlobs).toHaveBeenCalledWith(root)
      expect(logger.warn.mock.calls).toEqual([['one'], ['two']])
    })

    it('should run every test when the config of the tests changed', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['vitest.config.ts'])
      await vitestPrecommitAction(ctx)
      expect(vi.mocked(runNpmBin).mock.lastCall![1]).toEqual([
        ...SELECTED_TESTS_ARGS,
        'libs/x/src/a.test.ts',
        'libs/x/src/b.test.ts',
        'libs/x/src/c.test.ts',
      ])
    })

    it('should end with the failure of vitest', async () => {
      vi.mocked(getChangedFilesSinceLastCommit).mockResolvedValue(['libs/x/src/a.test.ts'])
      vi.mocked(runNpmBin).mockRejectedValue(new Error('vitest failed'))
      await expect(vitestPrecommitAction(ctx)).rejects.toThrow('vitest failed')
    })
  })

  describe(vitestPrepushAction.name, () => {
    it('should run vitest on the tests that the changes since the last push affect', async () => {
      vi.mocked(getChangedFilesSinceLastPush).mockResolvedValue(['libs/x/src/b.ts'])
      await vitestPrepushAction(ctx)
      expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
        'vitest',
        [...SELECTED_TESTS_ARGS, 'libs/x/src/b.test.ts'],
        { cwd: root, stdio: 'inherit' }
      )
      expect(logger.log).toHaveBeenCalledExactlyOnceWith('1 test files affected by changes since last push')
    })

    it('should run every test when the branch has no upstream', async () => {
      vi.mocked(getChangedFilesSinceLastPush).mockResolvedValue(undefined)
      await vitestPrepushAction(ctx)
      expect(runNpmBin).toHaveBeenCalledExactlyOnceWith('vitest', SELECTED_TESTS_ARGS, {
        cwd: root,
        stdio: 'inherit',
      })
      expect(logger.log).toHaveBeenCalledExactlyOnceWith('No upstream branch: every test runs.')
    })
  })

  describe(vitestPrepublishAction.name, () => {
    it('should run vitest with coverage on every test, with the arguments as written, and check the coverage', async () => {
      await vitestPrepublishAction(ctx)
      expect(runNpmBin).toHaveBeenCalledExactlyOnceWith(
        'vitest',
        ['--config=vitest.config.ts', '--reporter=dot', '--run', '--coverage'],
        { cwd: root, stdio: 'inherit' }
      )
      expect(checkCoverage).toHaveBeenCalledExactlyOnceWith(logger)
    })

    it('should check the coverage after vitest failed, and end with the failure of vitest', async () => {
      const vitestFailure = new Error('vitest failed')
      vi.mocked(runNpmBin).mockRejectedValue(vitestFailure)
      vi.mocked(checkCoverage).mockRejectedValue(new CheckFailedError('2 files with missing coverage found.'))
      await expect(vitestPrepublishAction(ctx)).rejects.toBe(vitestFailure)
      expect(checkCoverage).toHaveBeenCalledTimes(1)
    })

    it('should end with the failure of the coverage check when vitest passed', async () => {
      const coverageFailure = new CheckFailedError('2 files with missing coverage found.')
      vi.mocked(checkCoverage).mockRejectedValue(coverageFailure)
      await expect(vitestPrepublishAction(ctx)).rejects.toBe(coverageFailure)
    })

    it('should end with a failure of vitest that is no error as an error', async () => {
      vi.mocked(runNpmBin).mockRejectedValue('not an error')
      await expect(vitestPrepublishAction(ctx)).rejects.toThrow('not an error')
    })
  })
})
