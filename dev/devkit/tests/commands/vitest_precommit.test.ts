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
import { getTestsDependentOnChangesSinceLastCommit } from '../../src/lib/test/getTestsDependentOnChangesSinceLastCommit'
import { importGraphOfRepo } from '../../src/lib/test/importGraphOfRepo'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { testFilesOfRepo } from '../../src/lib/test/testFilesOfRepo'
import upath from 'upath'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../../src/commands/vitest_precommit'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('../../src/lib/test/getTestsDependentOnChangesSinceLastCommit', () => {
  return { getTestsDependentOnChangesSinceLastCommit: vi.fn() }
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

describe(vitestPrecommitAction.name, () => {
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

  it('should run the tests that the changes since the last commit affect, and say how many with --debug', async () => {
    const imports = new Map<string, string[]>()
    vi.mocked(importGraphOfRepo).mockResolvedValue(imports)
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts', 'gone.test.ts'])
    vi.mocked(fs.existsSync).mockImplementation((file) => {
      return file !== 'gone.test.ts'
    })
    await vitestPrecommitAction(ctxOf({ debug: true }))
    expect(getTestsDependentOnChangesSinceLastCommit).toHaveBeenCalledWith({ imports })
    expect(logger.debug).toHaveBeenCalledWith('1 test files affected by changes since last commit')
  })

  it('should select no test that is not a test of the repo, and count only the repo tests', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue([
      'a.test.ts',
      'dev/playground/src/p.test.ts',
      'ignored/i.test.ts',
      'b.test.ts',
    ])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrecommitAction(ctxOf({ debug: true }))
    expect(logger.debug).toHaveBeenCalledWith('2 test files affected by changes since last commit')
    expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', 'b.test.ts', ...REPORT], LIVE)
    expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, ['a.test.ts', 'b.test.ts'])
  })

  it('should not hold what vitest prints with --debug, and still check that the tests ran', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrecommitAction(ctxOf({ debug: true }))
    expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], LIVE)
    expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, ['a.test.ts'])
  })

  it('should hold what vitest prints without --debug', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrecommitAction(ctxOf())
    expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], HELD)
  })

  it('should not say how many tests are affected without --debug', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    await vitestPrecommitAction(ctxOf())
    expect(logger.debug).not.toHaveBeenCalled()
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should run nothing when no test is affected', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue([])
    await vitestPrecommitAction(ctxOf({ debug: true }))
    expect(logger.debug).toHaveBeenCalledWith('0 test files affected by changes since last commit')
    expect(runNpmBin).not.toHaveBeenCalled()
  })

  it('should print nothing when vitest passes', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(runNpmBin).mockResolvedValue({ all: 'Tests 1 passed' } as never)
    await vitestPrecommitAction(ctxOf())
    expect(written).not.toHaveBeenCalled()
  })

  it('should print everything vitest wrote, once, and pass the failure on, when vitest fails', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    const failed = failedRun('FAIL a.test.ts\nexpected 1 to be 2')
    vi.mocked(runNpmBin).mockRejectedValue(failed)
    await expect(vitestPrecommitAction(ctxOf())).rejects.toBe(failed)
    expect(written.mock.calls).toEqual([['FAIL a.test.ts\nexpected 1 to be 2\n']])
  })

  it('should check that the tests that were to run did run, and take the report away', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts', 'gone.test.ts'])
    vi.mocked(fs.existsSync).mockImplementation((file) => {
      return file !== 'gone.test.ts'
    })
    await vitestPrecommitAction(ctxOf())
    expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, ['a.test.ts'])
    expect(fs.remove).toHaveBeenCalledWith(upath.resolve(REPORT_FILE))
  })

  it('should fail, printing nothing, when the check finds a test that did not run', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    const notRun = new Error('a.test.ts did not run')
    vi.mocked(checkTestsRan).mockRejectedValue(notRun)
    await expect(vitestPrecommitAction(ctxOf())).rejects.toBe(notRun)
    expect(written).not.toHaveBeenCalled()
    expect(fs.remove).toHaveBeenCalledWith(upath.resolve(REPORT_FILE))
  })

  it('should not check a run that failed, and take the report away', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(runNpmBin).mockRejectedValue(failedRun('FAIL'))
    await expect(vitestPrecommitAction(ctxOf())).rejects.toBeInstanceOf(ExecaError)
    expect(checkTestsRan).not.toHaveBeenCalled()
    expect(fs.remove).toHaveBeenCalledWith(upath.resolve(REPORT_FILE))
  })

  it('should pass on an error that is not a failed run, printing nothing', async () => {
    vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
    vi.mocked(fs.existsSync).mockReturnValue(true)
    const notStarted = new Error('vitest is not installed')
    vi.mocked(runNpmBin).mockRejectedValue(notStarted)
    await expect(vitestPrecommitAction(ctxOf())).rejects.toBe(notStarted)
    expect(written).not.toHaveBeenCalled()
  })

  describe('the color of the held vitest', () => {
    it('should be asked for color when devkit prints color', async () => {
      colors.enabled = true
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      await vitestPrecommitAction(ctxOf())
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], {
        all: true,
        env: { FORCE_COLOR: '1' },
      })
    })

    it('should be asked for no color when devkit prints none', async () => {
      colors.enabled = false
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      await vitestPrecommitAction(ctxOf())
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], HELD)
    })
  })
})
