import type { RunContext } from '@bemoje/cli/RunContext'
import { afterEach } from 'vitest'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { importGraphOfRepo } from '../lib/importGraphOfRepo'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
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
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn() } }
})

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
  const logger = { log: vi.fn() }
  const ctxOf = <Ctx extends RunContext>(...files: string[]) => {
    return createRunContext<Ctx>({ args: [files], logger })
  }

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe(vitestRunAction.name, () => {
    it('should run vitest on the files given that are there, and say nothing of a change', async () => {
      vi.mocked(fs.existsSync).mockImplementation((file) => {
        return file !== 'gone.test.ts'
      })
      await vitestRunAction(ctxOf('a.test.ts', 'gone.test.ts', 'b.test.ts'))
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts', 'b.test.ts'], {
        stdio: 'inherit',
      })
      expect(logger.log).not.toHaveBeenCalled()
    })

    it('should run nothing when no file is given or none is there', async () => {
      vi.mocked(fs.existsSync).mockReturnValue(false)
      await vitestRunAction(ctxOf())
      await vitestRunAction(ctxOf('gone.test.ts'))
      expect(runNpmBin).not.toHaveBeenCalled()
    })
  })

  describe(vitestPrecommitAction.name, () => {
    it('should run the tests that the changes since the last commit affect, and say how many', async () => {
      const imports = new Map<string, string[]>()
      vi.mocked(importGraphOfRepo).mockResolvedValue(imports)
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue(['a.test.ts', 'gone.test.ts'])
      vi.mocked(fs.existsSync).mockImplementation((file) => {
        return file !== 'gone.test.ts'
      })
      await vitestPrecommitAction(ctxOf())
      expect(getTestsDependentOnChangesSinceLastCommit).toHaveBeenCalledWith({ imports })
      expect(logger.log).toHaveBeenCalledWith('1 test files affected by changes since last commit')
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts'], { stdio: 'inherit' })
    })

    it('should run nothing when no test is affected', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastCommit).mockResolvedValue([])
      await vitestPrecommitAction(ctxOf())
      expect(logger.log).toHaveBeenCalledWith('0 test files affected by changes since last commit')
      expect(runNpmBin).not.toHaveBeenCalled()
    })
  })

  describe(vitestPrepushAction.name, () => {
    it('should run the tests that the changes since the last push affect, and say how many', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue(['a.test.ts'])
      vi.mocked(fs.existsSync).mockReturnValue(true)
      await vitestPrepushAction(ctxOf())
      expect(logger.log).toHaveBeenCalledWith('1 test files affected by changes since last push')
      expect(runNpmBin).toHaveBeenCalledWith('vitest', [...SELECTED, 'a.test.ts'], { stdio: 'inherit' })
    })

    it('should run every test, with no file named, when the branch has no upstream', async () => {
      vi.mocked(getTestsDependentOnChangesSinceLastPush).mockResolvedValue(undefined)
      await vitestPrepushAction(ctxOf())
      expect(logger.log).toHaveBeenCalledWith('No upstream branch: every test runs.')
      expect(runNpmBin).toHaveBeenCalledWith('vitest', SELECTED, { stdio: 'inherit' })
    })
  })

  describe(vitestPrepublishAction.name, () => {
    it('should run every test with coverage', async () => {
      await vitestPrepublishAction()
      expect(runNpmBin).toHaveBeenCalledWith(
        'vitest',
        ['--config=vitest.config.ts', '--reporter=agent', '--run', '--coverage'],
        { stdio: 'inherit' }
      )
    })
  })
})
