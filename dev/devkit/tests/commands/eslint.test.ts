import { CheckFailedError } from '../../src/lib/CheckFailedError'
import { afterEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { lintRepo } from '../../src/lib/lint/lintRepo'
import { eslintAction } from '../../src/commands/eslint'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../src/lib/lint/lintRepo', () => {
  return { lintRepo: vi.fn() }
})

const NOTHING = { files: 9, linted: 0, skipped: [], errors: '', warnings: '', errorCount: 0 } as const

describe(eslintAction.name, () => {
  const logger = { log: vi.fn(), warn: vi.fn(), debug: vi.fn() }

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should print the warnings to stderr, and pass on them', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ ...NOTHING, warnings: 'a.ts: 1 warning' })
    await eslintAction(createRunContext({ logger }))
    expect(logger.warn.mock.calls).toEqual([['a.ts: 1 warning']])
    expect(logger.log).not.toHaveBeenCalled()
    expect(logger.debug).not.toHaveBeenCalled()
  })

  it('should print nothing when ESLint reported nothing', async () => {
    vi.mocked(lintRepo).mockResolvedValue(NOTHING)
    await eslintAction(createRunContext({ logger }))
    expect(logger.log).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('should say how many files were linted with --debug only', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ ...NOTHING, linted: 2 })
    await eslintAction(createRunContext({ logger, opts: { debug: true } }))
    expect(logger.debug).toHaveBeenCalledWith('2 of 9 files linted.')
  })

  it('should name each file that is not linted', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ ...NOTHING, skipped: ['a.ts'] })
    await eslintAction(createRunContext({ logger }))
    expect(logger.warn.mock.calls).toEqual([['a.ts is not linted: it is a link or behind one.']])
  })

  it('should print the errors and fail on them', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ ...NOTHING, errors: 'a.ts: 1 error', errorCount: 1 })
    await expect(eslintAction(createRunContext({ logger }))).rejects.toThrow(CheckFailedError)
    expect(logger.log.mock.calls).toEqual([['a.ts: 1 error']])
  })

  it('should give nothing', () => {
    expectTypeOf(eslintAction).returns.resolves.toBeVoid()
  })
})
