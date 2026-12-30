import { CheckFailedError } from '../../src/lib/CheckFailedError'
import type { UnusedExports } from '../../src/repo/exports/UnusedExports'
import { afterEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { deadFilesAction } from '../../src/commands/dead-files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findWorkspace } from '../../src/repo/workspaces/findWorkspace'
import { getUnusedExports } from '../../src/repo/exports/getUnusedExports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../src/repo/exports/getUnusedExports')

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
      found('string', { deadFiles: ['libs/string/src/internal/dead.ts'] }),
      found('tags'),
      found('work', { deadFiles: ['dev/work/src/a.ts', 'dev/work/src/b.ts'] }),
    ])
    const { result, logger } = run()
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(/^3 dead file\(s\).*use each outside tests, or delete it with its tests$/)
    expect(logger.error.mock.calls.flat()).toEqual([
      '@bemoje/string:',
      '  libs/string/src/internal/dead.ts',
      '@bemoje/work:',
      '  dev/work/src/a.ts',
      '  dev/work/src/b.ts',
    ])
  })

  it('should pass with one line when no file is dead, whatever exports of a lib are unused', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('string', {
        unused: [{ name: 'strSwap', file: 'libs/string/src/strSwap.ts', kind: 'value' }],
      }),
    ])
    const { result, logger } = run()
    expectTypeOf(deadFilesAction).returns.resolves.toBeVoid()
    await expect(result).resolves.toBeUndefined()
    expect(logger.log.mock.calls).toEqual([['No dead files.']])
    expect(logger.error).not.toHaveBeenCalled()
  })
})
