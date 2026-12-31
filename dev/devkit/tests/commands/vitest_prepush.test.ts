import type { RunContext } from '@bemoje/cli/RunContext'
import { ExecaError } from '@bemoje/run/ExecaError'
import { afterEach } from 'vitest'
import { checkTestsRan } from '../../src/lib/test/checkTestsRan'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTestsDependentOnChangesSinceBaseCommit } from '../../src/lib/test/getTestsDependentOnChangesSinceBaseCommit'
import { importGraphOfRepo } from '../../src/lib/test/importGraphOfRepo'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { testFilesOfRepo } from '../../src/lib/test/testFilesOfRepo'
import { vi } from 'vitest'
import { vitestPrepushAction } from '../../src/commands/vitest_prepush'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('../../src/lib/test/getTestsDependentOnChangesSinceBaseCommit', () => {
  return { getTestsDependentOnChangesSinceBaseCommit: vi.fn() }
})
vi.mock('../../src/lib/test/importGraphOfRepo', () => {
  return { importGraphOfRepo: vi.fn() }
})
vi.mock('../../src/lib/test/checkTestsRan', () => {
  return { checkTestsRan: vi.fn() }
})
vi.mock('../../src/lib/test/testFilesOfRepo', () => {
  return { testFilesOfRepo: vi.fn() }
})
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), remove: vi.fn() } }
})

const REPORT_FILE = `.cache/vitest/report-${process.pid}.json`
const REPORT = ['--reporter=json', `--outputFile.json=${REPORT_FILE}`] as const
const HELD = { all: true, env: { NO_COLOR: '1' } } as const
const LIVE = { stdio: ['ignore', 'inherit', 'inherit'] } as const

const SELECTED = [
  '--config=vitest.config.ts',
  '--reporter=agent',
  '--cache',
  '--fs-module-cache',
  '--fs-module-cache-path',
  '.cache/vitest/modules',
  '--run',
] as const

describe(vitestPrepushAction.name, () => {
  const logger = { log: vi.fn(), debug: vi.fn() }
  const ctxOf = <Ctx extends RunContext>(opts: object = {}, ...files: string[]) => {
    return createRunContext<Ctx>({ args: [files], opts, logger })
  }
  const failedRun = (all: string) => {
    return Object.assign(Object.setPrototypeOf(new Error('failed'), ExecaError.prototype) as ExecaError, { all })
  }
  const written = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  const enabledBefore = colors.enabled

  beforeEach(() => {
    colors.enabled = false
  })

  beforeEach(() => {
    vi.mocked(testFilesOfRepo).mockResolvedValue(['a.test.ts', 'b.test.ts', 'gone.test.ts'])
  })

  afterEach(() => {
    colors.enabled = enabledBefore
    vi.clearAllMocks()
    vi.mocked(runNpmBin).mockReset()
    vi.mocked(checkTestsRan).mockReset()
  })

  it('should run the tests that the changes since the base commit affect, and say how many with --debug', async () => {
    vi.mocked(getTestsDependentOnChangesSinceBaseCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrepushAction(ctxOf({ debug: true }))
    expect(logger.debug).toHaveBeenCalledWith('1 test files affected by changes since base commit')
    expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], LIVE)
  })

  it('should select no test that is not a test of the repo', async () => {
    vi.mocked(getTestsDependentOnChangesSinceBaseCommit).mockResolvedValue([
      'a.test.ts',
      'dev/playground/src/p.test.ts',
    ])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrepushAction(ctxOf({ debug: true }))
    expect(logger.debug).toHaveBeenCalledWith('1 test files affected by changes since base commit')
    expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, ['a.test.ts'])
  })

  it('should run every test, with no file named, when there is no base commit', async () => {
    vi.mocked(getTestsDependentOnChangesSinceBaseCommit).mockResolvedValue(undefined)
    await vitestPrepushAction(ctxOf())
    expect(logger.log).toHaveBeenCalledWith('No base commit: every test runs.')
    expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, ...REPORT], HELD)
    expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, undefined)
  })

  it('should print everything vitest wrote when it fails', async () => {
    vi.mocked(getTestsDependentOnChangesSinceBaseCommit).mockResolvedValue(undefined)
    vi.mocked(runNpmBin).mockRejectedValue(failedRun('FAIL'))
    await expect(vitestPrepushAction(ctxOf())).rejects.toBeInstanceOf(ExecaError)
    expect(written.mock.calls).toEqual([['FAIL\n']])
  })
})
