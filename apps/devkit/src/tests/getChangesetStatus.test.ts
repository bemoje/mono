import type { ChangesetNaming } from '../lib/changeset/ChangesetNaming'
import { createTestWorkspace } from '@bemoje/monorepo/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangesetStatus } from '../lib/changeset/getChangesetStatus'
import { getSeenWhy } from '../lib/changeset/getSeenWhy'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { it } from 'vitest'
import { readChangesets } from '../lib/changeset/readChangesets'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      readJsonSync: () => {
        return {}
      },
    },
  }
})
vi.mock('@bemoje/run/runProgramSync')
vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../lib/changeset/getSeenWhy')
vi.mock('@bemoje/monorepo/getWorkspaces')
vi.mock('../lib/changeset/readChangesets')
vi.mock('../lib/changeset/readSeenMarks', () => {
  return {
    readSeenMarks: () => {
      return {}
    },
  }
})

const RELEASE = 'release-commit'
const CHANGESET_COMMIT = 'changeset-commit'
const SRC_FILE = 'libs/a/src/a.ts'
const WORKSPACE_NAME = '@fix/a'

function verdictOf(state: { versionNow?: string; changeset?: boolean; seen?: boolean }) {
  const { versionNow = '1.0.0', changeset = false, seen = false } = state
  vi.mocked(getWorkspaces).mockReturnValue([
    createTestWorkspace(WORKSPACE_NAME, 'libs/a', { version: versionNow }),
  ])
  const named: ChangesetNaming[] = [{ file: 'one.md', bump: 'patch', added: CHANGESET_COMMIT }]
  vi.mocked(readChangesets).mockReturnValue(new Map(changeset ? [[WORKSPACE_NAME, named]] : []))
  vi.mocked(getSeenWhy).mockReturnValue(seen ? 'same build' : undefined)
  vi.mocked(runProgramSync).mockImplementation(((_program: string, [command]: string[]) => {
    if (command === 'merge-base') {
      throw new Error('the changeset was added after the release')
    }
    const stdout = {
      log: RELEASE,
      diff: SRC_FILE,
      show: JSON.stringify({ name: WORKSPACE_NAME, version: '1.0.0' }),
    }[command]
    return { stdout: stdout ?? '' }
  }) as never)
  return getChangesetStatus({ sharedBuildFiles: [] }).rows.map((row) => {
    return row.verdict
  })
}

describe(getChangesetStatus.name, () => {
  it('should say NEEDS A CHANGESET for a workspace changed since its last release with no changeset', () => {
    expect(verdictOf({})).toEqual(['NEEDS A CHANGESET'])
  })

  it('should say ok: changeset for a workspace changed with a changeset', () => {
    expect(verdictOf({ changeset: true })).toEqual(['ok: changeset'])
  })

  it('should say ok: bumped by hand for a workspace whose version was raised by hand', () => {
    expect(verdictOf({ versionNow: '1.1.0' })).toEqual(['ok: bumped by hand'])
  })

  it('should say DOUBLE BUMP for a workspace with a changeset and a version raised by hand', () => {
    expect(verdictOf({ versionNow: '1.1.0', changeset: true })).toEqual(['DOUBLE BUMP'])
  })

  it('should say ok: seen for a workspace whose changed files a mark covers', () => {
    expect(verdictOf({ seen: true })).toEqual(['ok: seen'])
  })

  it('should list a private workspace that a changeset names, and no other', () => {
    const named: ChangesetNaming[] = [{ file: 'one.md', bump: 'minor', added: CHANGESET_COMMIT }]
    vi.mocked(getWorkspaces).mockReturnValue([
      createTestWorkspace('@fix/a', 'libs/a', { version: '1.0.0' }),
      createTestWorkspace('@fix/p', 'libs/p', { private: true }),
      createTestWorkspace('@fix/q', 'libs/q', { private: true }),
    ])
    vi.mocked(readChangesets).mockReturnValue(
      new Map([
        ['@fix/a', named],
        ['@fix/p', named],
      ])
    )
    vi.mocked(runProgramSync).mockReturnValue({ stdout: '' } as never)
    expect(getChangesetStatus({ sharedBuildFiles: [] }).privateNamed).toEqual([
      { name: '@fix/p', changesets: named },
    ])
  })

  it('should list a name in a changeset that no workspace has, and no other', () => {
    const named: ChangesetNaming[] = [{ file: 'one.md', bump: 'patch', added: CHANGESET_COMMIT }]
    vi.mocked(getWorkspaces).mockReturnValue([
      createTestWorkspace('@fix/a', 'libs/a', { version: '1.0.0' }),
      createTestWorkspace('@fix/p', 'libs/p', { private: true }),
    ])
    vi.mocked(readChangesets).mockReturnValue(
      new Map([
        ['@fix/a', named],
        ['@fix/p', named],
        ['@fix/typo', named],
      ])
    )
    vi.mocked(runProgramSync).mockReturnValue({ stdout: '' } as never)
    expect(getChangesetStatus({ sharedBuildFiles: [] }).unknownNamed).toEqual([
      { name: '@fix/typo', changesets: named },
    ])
  })
})
