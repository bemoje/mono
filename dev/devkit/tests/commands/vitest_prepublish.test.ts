import type { RunContext } from '@bemoje/cli/RunContext'
import { ExecaError } from '@bemoje/run/ExecaError'
import { afterEach } from 'vitest'
import { checkTestsRan } from '../../src/lib/test/checkTestsRan'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'
import { vitestPrepublishAction } from '../../src/commands/vitest_prepublish'

vi.mock('@bemoje/run/runNpmBin', () => {
  return { runNpmBin: vi.fn() }
})
vi.mock('../../src/lib/test/checkTestsRan', () => {
  return { checkTestsRan: vi.fn() }
})
vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), remove: vi.fn() } }
})

const REPORT_FILE = `.cache/vitest/report-${process.pid}.json`
const REPORT = ['--reporter=json', `--outputFile.json=${REPORT_FILE}`] as const
const HELD = { all: true, env: { NO_COLOR: '1' } } as const
const LIVE = { stdio: ['ignore', 'inherit', 'inherit'] } as const

describe(vitestPrepublishAction.name, () => {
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
