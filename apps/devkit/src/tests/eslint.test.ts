import { CheckFailedError } from '../lib/CheckFailedError'
import { afterEach } from 'vitest'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { eslint } from '@bemoje/monorepo/eslint'
import { eslintAction } from '../commands/eslint'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/eslint', () => {
  return { eslint: vi.fn() }
})

describe(eslintAction.name, () => {
  const logger = { log: vi.fn() }

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should print what ESLint reported and how many files were linted, and pass without an error', async () => {
    vi.mocked(eslint).mockResolvedValue({ files: 9, linted: 2, output: 'a.ts: 1 warning', errorCount: 0 })
    await eslintAction(createRunContext({ logger }))
    expect(logger.log.mock.calls).toEqual([
      ['a.ts: 1 warning'],
      ['2 of 9 files linted: the others came out clean as they are now'],
    ])
  })

  it('should fail when ESLint found an error', async () => {
    vi.mocked(eslint).mockResolvedValue({ files: 9, linted: 1, output: 'a.ts: 1 error', errorCount: 1 })
    await expect(eslintAction(createRunContext({ logger }))).rejects.toThrow(CheckFailedError)
  })
})
