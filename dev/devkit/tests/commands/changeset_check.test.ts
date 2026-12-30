import { CheckFailedError } from '../../src/lib/CheckFailedError'
import type { ChangesetStatus } from '../../src/lib/changeset/ChangesetStatus'
import type { ChangesetStatusRow } from '../../src/lib/changeset/ChangesetStatusRow'
import type { ChangesetVerdict } from '../../src/lib/changeset/ChangesetVerdict'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { changesetCheckAction } from '../../src/commands/changeset_check'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoChangesetStatus } from '../../src/lib/changeset/getRepoChangesetStatus'
import { getWorkspaces } from '../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { runGit } from '../../src/lib/test/runGit'
import { vi } from 'vitest'

vi.mock('../../src/lib/changeset/getRepoChangesetStatus')
vi.mock('../../src/lib/test/runGit')

const naming = { file: 'one.md', bump: 'patch', added: 'c1' } as const

function rowOf(name: string, verdict: ChangesetVerdict): ChangesetStatusRow {
  return {
    name,
    version: '1.0.0',
    verdict,
    unreleased: {
      versionCommit: 'r1',
      ownSrc: ['libs/a/src/a.ts'],
      ownExamples: [],
      ownFiles: [],
      changedFiles: ['libs/a/src/a.ts'],
      packageFields: [],
      bundled: [],
    },
    changesets: [naming],
    bumpedAfter: [naming],
    bundleOnly: false,
  }
}

function check(status: Partial<ChangesetStatus>) {
  vi.mocked(getRepoChangesetStatus).mockReturnValue({
    rows: [],
    unchanged: 0,
    releasedAt: {},
    privateNamed: [],
    unknownNamed: [],
    problems: [],
    ...status,
  })
  const logger = { error: vi.fn() }
  const result = changesetCheckAction(createRunContext<Parameters<typeof changesetCheckAction>[0]>({ logger }))
  return { result, logger }
}

describe(changesetCheckAction.name, () => {
  beforeEach(() => {
    vi.mocked(runGit).mockResolvedValue(['false'])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should fail on NEEDS A CHANGESET, print only the rows that fail and say what to do', async () => {
    const { result, logger } = check({
      rows: [rowOf('@fix/a', 'NEEDS A CHANGESET'), rowOf('@fix/b', 'ok: changeset')],
    })
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(/^1 published workspace.*changeset rebundle.*changeset seen/)
    expect(logger.error.mock.calls).toEqual([[expect.stringMatching(/^@fix\/a .*NEEDS A CHANGESET.*own src: 1/)]])
  })

  it.each<[string, Partial<ChangesetStatus>, string]>([
    ['a DOUBLE BUMP', { rows: [rowOf('@fix/a', 'DOUBLE BUMP')] }, '@fix/a'],
    ['a private workspace in a changeset', { privateNamed: [{ name: '@fix/p', changesets: [naming] }] }, '@fix/p'],
    ['an unknown name in a changeset', { unknownNamed: [{ name: '@fix/x', changesets: [naming] }] }, '@fix/x'],
  ])('should fail on %s and name it', async (_what, status, name) => {
    const { result, logger } = check(status)
    await expect(result).rejects.toThrow(CheckFailedError)
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining(name))
  })

  it('should pass and print nothing when every row is ok', async () => {
    const { result, logger } = check({
      rows: [rowOf('@fix/a', 'ok: changeset'), rowOf('@fix/b', 'ok: seen'), rowOf('@fix/c', 'ok: bumped by hand')],
    })
    await expect(result).resolves.toBeUndefined()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('should fail in a shallow clone without looking at the status', async () => {
    vi.mocked(runGit).mockResolvedValue(['true'])
    await expect(check({}).result).rejects.toThrow(/git fetch --unshallow/)
    expect(getRepoChangesetStatus).not.toHaveBeenCalled()
  })

  it('should read the workspaces anew, as an earlier step of the gate may have changed a package.json', async () => {
    const before = getWorkspaces()
    await check({}).result
    expect(getWorkspaces()).not.toBe(before)
  })
})
