import { CheckFailedError } from '../lib/CheckFailedError'
import type { UnusedExports } from '@bemoje/monorepo/UnusedExports'
import { afterEach } from 'vitest'
import { createRunContext } from './helpers/createRunContext'
import { deadFilesAction } from '../commands/dead-files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findWorkspace } from '@bemoje/monorepo/findWorkspace'
import { getUnusedExports } from '@bemoje/monorepo/getUnusedExports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getUnusedExports')

const found = (name: string, extra: Partial<UnusedExports> = {}): UnusedExports => {
  return { workspace: findWorkspace(name)!, exportCount: 10, unused: [], deadFiles: [], ...extra }
}

function run() {
  const logger = { log: vi.fn(), error: vi.fn() }
  const result = deadFilesAction(createRunContext<Parameters<typeof deadFilesAction>[0]>({ logger }))
  return { result, logger }
}

describe(deadFilesAction.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should fail naming each dead file by workspace and how many there are', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('array', { deadFiles: ['libs/array/src/internal/dead.ts'] }),
      found('monorepo'),
      found('work', { deadFiles: ['apps/work/src/a.ts', 'apps/work/src/b.ts'] }),
    ])
    const { result, logger } = run()
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(/^3 dead file\(s\).*use each outside tests, or delete it with its tests$/)
    expect(logger.error.mock.calls.flat()).toEqual([
      '@bemoje/array:',
      '  libs/array/src/internal/dead.ts',
      '@bemoje/work:',
      '  apps/work/src/a.ts',
      '  apps/work/src/b.ts',
    ])
  })

  it('should pass with one line when no file is dead, whatever exports of a lib are unused', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('array', {
        unused: [{ name: 'arrSwap', file: 'libs/array/src/arrSwap.ts', kind: 'value' }],
      }),
    ])
    const { result, logger } = run()
    await expect(result).resolves.toBeUndefined()
    expect(logger.log.mock.calls).toEqual([['No dead files.']])
    expect(logger.error).not.toHaveBeenCalled()
  })
})
