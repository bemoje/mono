import { afterEach } from 'vitest'
import { createImportGraph } from '../lib/createImportGraph'
import { createRunContext } from './helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { importGraphOfRepo } from '../lib/importGraphOfRepo'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { vi } from 'vitest'

vi.mock('../lib/createImportGraph', () => {
  return { createImportGraph: vi.fn() }
})
vi.mock('../lib/repoGlobs', () => {
  return { loadRepoGlobs: vi.fn() }
})

describe(importGraphOfRepo.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should warn of each problem of the globs of the repo, then give the import graph', async () => {
    const logger = { warn: vi.fn() }
    const graph = new Map([['a.ts', ['b.ts']]])
    vi.mocked(loadRepoGlobs).mockResolvedValue({ problems: [{ message: 'one' }, { message: 'two' }] } as never)
    vi.mocked(createImportGraph).mockResolvedValue(graph)
    expect(await importGraphOfRepo(createRunContext({ logger }))).toBe(graph)
    expect(logger.warn.mock.calls).toEqual([['one'], ['two']])
  })

  it('should not warn when the globs have no problem', async () => {
    const logger = { warn: vi.fn() }
    vi.mocked(loadRepoGlobs).mockResolvedValue({ problems: [] } as never)
    vi.mocked(createImportGraph).mockResolvedValue(new Map())
    await importGraphOfRepo(createRunContext({ logger }))
    expect(logger.warn).not.toHaveBeenCalled()
  })
})
