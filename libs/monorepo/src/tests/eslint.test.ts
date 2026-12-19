import type { LintGraph } from '../types/LintGraph'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { eslint } from '../eslint'
import { expect } from 'vitest'
import { getLintGraph } from '../getLintGraph'
import { getLintStamps } from '../getLintStamps'
import { hashOfFile } from '../hashOfFile'
import { it } from 'vitest'
import { lintFilesWithEslint } from '../lintFilesWithEslint'
import { readLintCache } from '../readLintCache'
import { vi } from 'vitest'
import { writeLintCache } from '../writeLintCache'

vi.mock('../getLintGraph')
vi.mock('../hashOfFile')
vi.mock('../lintFilesWithEslint')
vi.mock('../readLintCache')
vi.mock('../writeLintCache')

// b.ts imports a.ts
const GRAPH: LintGraph = {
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

describe(eslint.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should lint nothing, and not load ESLint, when every stamp is as stored', async () => {
    vi.mocked(getLintGraph).mockResolvedValue(GRAPH)
    vi.mocked(hashOfFile).mockImplementation(String)
    vi.mocked(readLintCache).mockReturnValue({ stamps: STAMPS })
    await expect(eslint()).resolves.toEqual({ files: 2, linted: 0, output: '', errorCount: 0 })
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
      output: 'b.ts: 1 error',
      errorCount: 1,
      clean: ['a.ts'],
      fixed: [],
    })
    await expect(eslint()).resolves.toEqual({ files: 2, linted: 2, output: 'b.ts: 1 error', errorCount: 1 })
    expect(lintFilesWithEslint).toHaveBeenCalledExactlyOnceWith(['a.ts', 'b.ts'])
    const { stamps } = vi.mocked(writeLintCache).mock.calls[0]![0]
    expect(Object.keys(stamps)).toEqual(['a.ts'])
    expect(stamps['a.ts']).not.toBe(STAMPS['a.ts'])
  })
})
