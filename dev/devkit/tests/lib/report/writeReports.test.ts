import type { ReportDefinition } from '../../../src/lib/report/ReportDefinition'
import { createRunContext } from '../../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { makeReport } from '../../../src/lib/report/makeReport'
import { readRepoState } from '../../../src/lib/report/readRepoState'
import { vi } from 'vitest'
import { writeReports } from '../../../src/lib/report/writeReports'
import { writeStoredReport } from '../../../src/lib/report/writeStoredReport'

// The state is asked of processes, the file is written to disk
vi.mock('../../../src/lib/report/makeReport')
vi.mock('../../../src/lib/report/readRepoState')
vi.mock('../../../src/lib/report/writeStoredReport')

const reportOf = (name: string): ReportDefinition => {
  return { name, title: name.toUpperCase(), kind: 'stored', columns: [] }
}

describe(writeReports.name, () => {
  it('should store a report that fails as its error and still write the others', async () => {
    const state = { tree: 't', commit: 'c', ignored: 'i' }
    vi.mocked(readRepoState).mockResolvedValue(state)
    vi.mocked(makeReport).mockImplementation(async (name) => {
      if (name === 'b') {
        throw new Error(`\u001B[31mcannot read ${getRepoRootDirpath()}/x.json\u001B[39m`)
      }
      return { rows: [] }
    })
    const logger = { log: vi.fn(), error: vi.fn() }
    const context = createRunContext({ logger })

    expect(await writeReports(['a', 'b', 'c'].map(reportOf), context.logger)).toEqual(['b'])

    const stored = vi.mocked(writeStoredReport).mock.calls.map(([, report]) => {
      return report
    })
    expect(stored).toMatchObject([
      { name: 'a', title: 'A', ...state, rows: [] },
      { name: 'b', title: 'B', ...state, error: 'cannot read x.json' },
      { name: 'c', title: 'C', ...state, rows: [] },
    ])
    expect(logger.error.mock.calls).toEqual([['b: cannot read x.json']])
  })

  it('should store no path of the checkout in any text of a report that was made', async () => {
    const root = getRepoRootDirpath()
    const windowsRoot = root.replaceAll('/', '\\')
    vi.mocked(makeReport).mockResolvedValue({
      rows: [
        { file: `${windowsRoot}\\dev\\a.ts`, line: 1, held: null },
        { file: `${root}/dev/a.ts`, line: 2, held: null },
        { file: `TS2307: cannot find '${windowsRoot}\\dev\\a.ts' from here`, line: 3, held: null },
      ],
      note: `read from ${root}/dev`,
    })

    await writeReports([reportOf('a')], createRunContext({ logger: { log: vi.fn() } }).logger)

    expect(vi.mocked(writeStoredReport).mock.lastCall![1]).toMatchObject({
      rows: [
        { file: 'dev\\a.ts', line: 1, held: null },
        { file: 'dev/a.ts', line: 2, held: null },
        { file: "TS2307: cannot find 'dev\\a.ts' from here", line: 3, held: null },
      ],
      note: 'read from dev',
    })
  })
})
