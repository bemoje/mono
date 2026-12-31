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
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'
import { vitestRunAction } from '../../src/commands/vitest_run'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('../../src/lib/test/checkTestsRan', () => {
  return { checkTestsRan: vi.fn() }
})
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), remove: vi.fn() } }
})

const SELECTED = [
  '--config=vitest.config.ts',
  '--reporter=agent',
  '--cache',
  '--fs-module-cache',
  '--fs-module-cache-path',
  '.cache/vitest/modules',
  '--run',
] as const

describe(vitestRunAction.name, () => {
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

  afterEach(() => {
    colors.enabled = enabledBefore
    vi.clearAllMocks()
    vi.mocked(runNpmBin).mockReset()
    vi.mocked(checkTestsRan).mockReset()
  })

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
