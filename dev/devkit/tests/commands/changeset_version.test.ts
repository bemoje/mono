import type { ChangesetStatus } from '../../src/lib/changeset/ChangesetStatus'
import type { ChangesetStatusRow } from '../../src/lib/changeset/ChangesetStatusRow'
import { afterEach } from 'vitest'
import { changesetVersionAction } from '../../src/commands/changeset_version'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoChangesetStatus } from '../../src/lib/changeset/getRepoChangesetStatus'
import { it } from 'vitest'
import { runChangesetCli } from '../../src/lib/changeset/runChangesetCli'
import { runInstall } from '../../src/repo/packages/runInstall'
import { vi } from 'vitest'
import { writeSeenMarks } from '../../src/lib/changeset/writeSeenMarks'

vi.mock('../../src/lib/changeset/getRepoChangesetStatus')
vi.mock('../../src/lib/changeset/readSeenMarks', () => {
  return {
    readSeenMarks: () => {
      return {}
    },
  }
})
vi.mock('../../src/repo/packages/runInstall')
vi.mock('../../src/lib/changeset/writeSeenMarks')
vi.mock('@bemoje/run/runProgram')
vi.mock('../../src/lib/changeset/runChangesetCli')

const unreleased = {
  versionCommit: 'r1',
  ownSrc: [],
  ownExamples: [],
  ownFiles: [],
  packageFields: [],
  changedFiles: [],
  bundled: [],
}
const doubleBump: ChangesetStatusRow = {
  name: '@fix/a',
  version: '1.1.0',
  verdict: 'DOUBLE BUMP',
  unreleased,
  changesets: [],
  bumpedAfter: [{ file: 'one.md', bump: 'patch', added: 'c1' }],
  bumpedFrom: '1.0.0',
  bundleOnly: false,
}

const privateNamed: ChangesetStatus['privateNamed'] = [
  { name: '@fix/p', changesets: [{ file: 'two.md', bump: 'minor', added: 'c2' }] },
]

const unknownNamed: ChangesetStatus['unknownNamed'] = [
  { name: '@fix/typo', changesets: [{ file: 'three.md', bump: 'patch', added: 'c3' }] },
]

function statusWith(rows: ChangesetStatus['rows'], named: Partial<ChangesetStatus> = {}) {
  vi.mocked(getRepoChangesetStatus).mockReturnValue({
    rows,
    unchanged: 0,
    releasedAt: {},
    privateNamed: [],
    unknownNamed: [],
    problems: [],
    ...named,
  })
  return { log: vi.fn(), warn: vi.fn(), error: vi.fn() }
}

function versionWith(rows: ChangesetStatus['rows'], named?: Partial<ChangesetStatus>) {
  const logger = statusWith(rows, named)
  return changesetVersionAction(createRunContext<Parameters<typeof changesetVersionAction>[0]>({ logger }))
}

const failedWith = (exitCode: number) => {
  return { failed: true, exitCode } as never
}
const passed = { failed: false } as never

describe(changesetVersionAction.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
    process.exitCode = undefined
  })

  it('should refuse on a DOUBLE BUMP without running changeset version', async () => {
    await versionWith([doubleBump])
    expect(process.exitCode).toBe(1)
    expect(runChangesetCli).not.toHaveBeenCalled()
    expect(runInstall).not.toHaveBeenCalled()
  })

  it('should refuse on a changeset that names a private workspace without running changeset version', async () => {
    await versionWith([], { privateNamed })
    expect(process.exitCode).toBe(1)
    expect(runChangesetCli).not.toHaveBeenCalled()
    expect(runInstall).not.toHaveBeenCalled()
  })

  it('should refuse on a changeset that names no workspace without running changeset version', async () => {
    await versionWith([], { unknownNamed })
    expect(process.exitCode).toBe(1)
    expect(runChangesetCli).not.toHaveBeenCalled()
    expect(runInstall).not.toHaveBeenCalled()
  })

  it('should set the exit code from the changeset CLI', async () => {
    vi.mocked(runChangesetCli).mockResolvedValue(failedWith(3))
    await versionWith([])
    expect(process.exitCode).toBe(3)
    expect(runInstall).not.toHaveBeenCalled()
    expect(writeSeenMarks).not.toHaveBeenCalled()
  })

  it('should set the exit code from the install', async () => {
    vi.mocked(runChangesetCli).mockResolvedValue(passed)
    vi.mocked(runInstall).mockResolvedValue(failedWith(2))
    await versionWith([])
    expect(process.exitCode).toBe(2)
    expect(writeSeenMarks).not.toHaveBeenCalled()
  })
})
