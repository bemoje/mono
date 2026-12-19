import type { RunContext } from '@bemoje/cli/RunContext'
import { ExecaError } from '@bemoje/run/ExecaError'
import { afterEach } from 'vitest'
import { checkTestsRan } from '../lib/checkTestsRan'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { importGraphOfRepo } from '../lib/importGraphOfRepo'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { testFilesOfRepo } from '../lib/testFilesOfRepo'
import { vi } from 'vitest'
import { vitestPrecommitAction } from '../commands/vitest'
import { vitestPrepublishAction } from '../commands/vitest'
import { vitestPrepushAction } from '../commands/vitest'
import { vitestRunAction } from '../commands/vitest'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit', () => {
  return { getTestsDependentOnChangesSinceLastCommit: vi.fn() }
})
vi.mock('@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush', () => {
  return { getTestsDependentOnChangesSinceLastPush: vi.fn() }
})
vi.mock('../lib/importGraphOfRepo', () => {
  return { importGraphOfRepo: vi.fn() }
})
vi.mock('../lib/checkTestsRan', () => {
  return { checkTestsRan: vi.fn() }
})
vi.mock('../lib/testFilesOfRepo', () => {
  return { testFilesOfRepo: vi.fn() }
})
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), remove: vi.fn() } }
})

const REPORT_FILE = `.cache/vitest/report-${process.pid}.json`
const REPORT = ['--reporter=json', `--outputFile.json=${REPORT_FILE}`]
const HELD = { all: true, env: {} }
const LIVE = { stdio: ['ignore', 'inherit', 'inherit'] }

const SELECTED = [
  '--config=vitest.config.ts',
  '--reporter=agent',
  '--cache',
  '--fs-module-cache',
  '--fs-module-cache-path',
  '.cache/vitest/modules',
  '--run',
]

describe('the actions of dk vitest', () => {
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

  describe(vitestRunAction.name, () => {
    it('should run vitest on the files given that are there, and say nothing of a change', async () => {
      vi.mocked(fs.existsSync).mockImplementation((file) => {
        return file !== 'gone.test.ts'
      })
      await vitestRunAction(ctxOf({}, 'a.test.ts', 'gone.test.ts', 'b.test.ts'))
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', 'b.test.ts'], {
        stdio: 'inherit',
      })
      expect(logger.log).not.toHaveBeenCalled()
      expect(logger.debug).not.toHaveBeenCalled()
    })

    it('should not hold what vitest prints, also when it fails', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(true)
      vi.mocked(runNpmBin).mockRejectedValue(failedRun('vitest output'))
      await expect(vitestRunAction(ctxOf({}, 'a.test.ts'))).rejects.toBeInstanceOf(ExecaError)
      expect(written).not.toHaveBeenCalled()
      expect(checkTestsRan).not.toHaveBeenCalled()
    })

    it('should run nothing when no file is given or none is there', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false)
      await vitestRunAction(ctxOf())
      await vitestRunAction(ctxOf({}, 'gone.test.ts'))
      expect(runNpmBin).not.toHaveBeenCalled()
    })
  })

  describe(vitestPrecommitAction.name, () => {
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
        'apps/playground/src/p.test.ts',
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
      expect(fs.remove).toHaveBeenCalledWith(REPORT_FILE)
    })

    it('should fail, printing nothing, when the check finds a test that did not run', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      const notRun = new Error('a.test.ts did not run')
      vi.mocked(checkTestsRan).mockRejectedValue(notRun)
      await expect(vitestPrecommitAction(ctxOf())).rejects.toBe(notRun)
      expect(written).not.toHaveBeenCalled()
      expect(fs.remove).toHaveBeenCalledWith(REPORT_FILE)
    })

    it('should not check a run that failed, and take the report away', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      vi.mocked(runNpmBin).mockRejectedValue(failedRun('FAIL'))
      await expect(vitestPrecommitAction(ctxOf())).rejects.toBeInstanceOf(ExecaError)
      expect(checkTestsRan).not.toHaveBeenCalled()
      expect(fs.remove).toHaveBeenCalledWith(REPORT_FILE)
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

      it('should be given no color variable when devkit prints none', async () => {
        colors.enabled = false
        vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts'])
        vi.mocked(fs.existsSync).mockReturnValue(true)
        await vitestPrecommitAction(ctxOf())
        expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], HELD)
      })
    })
  })

  describe(vitestPrepushAction.name, () => {
    it('should run the tests that the changes since the last push affect, and say how many with --debug', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      await vitestPrepushAction(ctxOf({ debug: true }))
      expect(logger.debug).toHaveBeenCalledWith('1 test files affected by changes since last push')
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', ...REPORT], LIVE)
    })

    it('should select no test that is not a test of the repo', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue([
        'a.test.ts',
        'apps/playground/src/p.test.ts',
      ])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      await vitestPrepushAction(ctxOf({ debug: true }))
      expect(logger.debug).toHaveBeenCalledWith('1 test files affected by changes since last push')
      expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, ['a.test.ts'])
    })

    it('should run every test, with no file named, when the branch has no upstream', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue(undefined)
      await vitestPrepushAction(ctxOf())
      expect(logger.log).toHaveBeenCalledWith('No upstream branch: every test runs.')
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, ...REPORT], HELD)
      expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, undefined)
    })

    it('should print everything vitest wrote when it fails', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue(undefined)
      vi.mocked(runNpmBin).mockRejectedValue(failedRun('FAIL'))
      await expect(vitestPrepushAction(ctxOf())).rejects.toBeInstanceOf(ExecaError)
      expect(written.mock.calls).toEqual([['FAIL\n']])
    })
  })

  describe(vitestPrepublishAction.name, () => {
    it('should run every test with coverage, holding what vitest prints', async () => {
      await vitestPrepublishAction(ctxOf())
      expect(runNpmBin).toHaveBeenCalledWith(
        'vitest',
        ['--config=vitest.config.ts', '--reporter=agent', '--run', '--coverage', ...REPORT],
        HELD
      )
      expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, undefined)
      expect(written).not.toHaveBeenCalled()
    })

    it('should not hold what vitest prints with --debug', async () => {
      await vitestPrepublishAction(ctxOf({ debug: true }))
      expect(runNpmBin).toHaveBeenCalledWith(
        'vitest',
        ['--config=vitest.config.ts', '--reporter=agent', '--run', '--coverage', ...REPORT],
        LIVE
      )
      expect(checkTestsRan).toHaveBeenCalledWith(REPORT_FILE, undefined)
    })

    it('should print everything vitest wrote, also a coverage threshold, when it fails', async () => {
      vi.mocked(runNpmBin).mockRejectedValue(failedRun('ERROR: coverage threshold'))
      await expect(vitestPrepublishAction(ctxOf())).rejects.toBeInstanceOf(ExecaError)
      expect(written.mock.calls).toEqual([['ERROR: coverage threshold\n']])
    })
  })
})
