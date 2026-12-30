import { CheckFailedError } from '../../src/lib/CheckFailedError'
import { afterEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { lintRepo } from '../../src/lib/lint/lintRepo'
import { eslintAction } from '../../src/commands/eslint'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../src/lib/lint/lintRepo', () => {
  return { lintRepo: vi.fn() }
})

describe(eslintAction.name, () => {
  const logger = { log: vi.fn(), debug: vi.fn() }

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should print what ESLint reported, and pass without an error', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ files: 9, linted: 2, output: 'a.ts: 1 warning', errorCount: 0 })
    await eslintAction(createRunContext({ logger }))
    expect(logger.log.mock.calls).toEqual([['a.ts: 1 warning']])
    expect(logger.debug).not.toHaveBeenCalled()
  })

  it('should print nothing when ESLint reported nothing', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ files: 9, linted: 0, output: '', errorCount: 0 })
    await eslintAction(createRunContext({ logger }))
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should say how many files were linted with --debug only', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ files: 9, linted: 2, output: '', errorCount: 0 })
    await eslintAction(createRunContext({ logger, opts: { debug: true } }))
    expect(logger.debug).toHaveBeenCalledWith('2 of 9 files linted.')
  })

  it('should fail when ESLint found an error', async () => {
    vi.mocked(lintRepo).mockResolvedValue({ files: 9, linted: 1, output: 'a.ts: 1 error', errorCount: 1 })
    await expect(eslintAction(createRunContext({ logger }))).rejects.toThrow(CheckFailedError)
  })
})
