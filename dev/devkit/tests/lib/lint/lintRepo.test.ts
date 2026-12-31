import type { LintGraph } from '../../../src/lib/lint/LintGraph'
import type { LintSummary } from '../../../src/lib/lint/LintSummary'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { lintRepo } from '../../../src/lib/lint/lintRepo'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findLinksInPath } from '../../../src/repo/files/findLinksInPath'
import { getLintGraph } from '../../../src/lib/lint/getLintGraph'
import { getLintStamps } from '../../../src/lib/lint/getLintStamps'
import { hashOfFile } from '../../../src/repo/files/hashOfFile'
import { it } from 'vitest'
import { lintFilesWithEslint } from '../../../src/lib/lint/lintFilesWithEslint'
import { readLintCache } from '../../../src/lib/lint/readLintCache'
import { vi } from 'vitest'
import { writeLintCache } from '../../../src/lib/lint/writeLintCache'

vi.mock('../../../src/lib/lint/getLintGraph')
vi.mock('../../../src/repo/files/findLinksInPath')
vi.mock('../../../src/repo/files/hashOfFile')
vi.mock('../../../src/lib/lint/lintFilesWithEslint')
vi.mock('../../../src/lib/lint/readLintCache')
vi.mock('../../../src/lib/lint/writeLintCache')

// b.ts imports a.ts
const GRAPH: Readonly<LintGraph> = {
  files: ['a.ts', 'b.ts'],
  imports: { 'b.ts': ['a.ts'] },
  unknown: [],
  hashes: { 'a.ts': 'a', 'b.ts': 'b' },
  global: [],
  repoFiles: ['a.ts', 'b.ts'],
}

/** The stamps of GRAPH with the files as they are before the run. */
const STAMPS = Object.fromEntries(
  [...getLintStamps(GRAPH, String).files].map(([file, { stamp }]) => {
    return [file, stamp]
  })
)

describe(lintRepo.name, () => {
  beforeEach(() => {
    vi.mocked(findLinksInPath).mockReturnValue([])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should lint nothing, and not load ESLint, when every stamp is as stored', async () => {
    vi.mocked(getLintGraph).mockResolvedValue(GRAPH)
    vi.mocked(hashOfFile).mockImplementation(String)
    vi.mocked(readLintCache).mockReturnValue({ stamps: STAMPS })
    await expect(lintRepo()).resolves.toEqual({
      files: 2,
      linted: 0,
      skipped: [],
      errors: '',
      warnings: '',
      errorCount: 0,
    })
    expect(lintFilesWithEslint).not.toHaveBeenCalled()
    expect(writeLintCache).toHaveBeenCalledExactlyOnceWith({
      imports: { imports: GRAPH.imports, unknown: [], hashes: GRAPH.hashes },
      stamps: STAMPS,
    })
  })

  it('should lint the files whose stamp changed, give what ESLint reported, and stamp those that came out clean', async () => {
    vi.mocked(getLintGraph).mockResolvedValue(GRAPH)
    vi.mocked(hashOfFile).mockImplementation((file) => {
      return file === 'a.ts' ? 'a changed' : file
    })
    vi.mocked(readLintCache).mockReturnValue({ stamps: STAMPS })
    vi.mocked(lintFilesWithEslint).mockResolvedValue({
      errors: 'b.ts: 1 error',
      warnings: 'a.ts: 1 warning',
      errorCount: 1,
      clean: ['a.ts'],
      fixed: [],
    })
    await expect(lintRepo()).resolves.toEqual({
      files: 2,
      linted: 2,
      skipped: [],
      errors: 'b.ts: 1 error',
      warnings: 'a.ts: 1 warning',
      errorCount: 1,
    })
    expect(lintFilesWithEslint).toHaveBeenCalledExactlyOnceWith(['a.ts', 'b.ts'])
    const { stamps } = vi.mocked(writeLintCache).mock.calls[0]![0]
    expect(Object.keys(stamps)).toEqual(['a.ts'])
    expect(stamps['a.ts']).not.toBe(STAMPS['a.ts'])
  })

  it('should not give ESLint a file behind a link, as it writes its fixes, and not stamp it', async () => {
    vi.mocked(getLintGraph).mockResolvedValue(GRAPH)
    vi.mocked(hashOfFile).mockImplementation(String)
    vi.mocked(readLintCache).mockReturnValue({ stamps: {} })
    vi.mocked(findLinksInPath).mockImplementation((_dirpath, file) => {
      return file === 'a.ts' ? ['/repo/a.ts'] : []
    })
    vi.mocked(lintFilesWithEslint).mockResolvedValue({
      errors: '',
      warnings: '',
      errorCount: 0,
      clean: ['b.ts'],
      fixed: [],
    })
    await expect(lintRepo()).resolves.toMatchObject({ files: 2, linted: 1, skipped: ['a.ts'] })
    expect(lintFilesWithEslint).toHaveBeenCalledExactlyOnceWith(['b.ts'])
    expect(Object.keys(vi.mocked(writeLintCache).mock.calls[0]![0].stamps)).toEqual(['b.ts'])
  })

  it('should give a summary', () => {
    expectTypeOf(lintRepo).returns.resolves.toEqualTypeOf<LintSummary>()
  })
})
