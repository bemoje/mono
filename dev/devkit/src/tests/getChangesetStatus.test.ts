import type { ChangesetNaming } from '../lib/changeset/ChangesetNaming'
import { createTestWorkspace } from './helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangesetStatus } from '../lib/changeset/getChangesetStatus'
import { getSeenWhy } from '../lib/changeset/getSeenWhy'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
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
vi.mock('../repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../lib/changeset/getSeenWhy')
vi.mock('../repo/workspaces/getWorkspaces')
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
const SHARED_FILE = 'tsconfig.json'
const WORKSPACE_NAME = '@fix/a'

/** A commit that changed the version line of the workspace. It added the package.json when there is no `from`. */
interface VersionCommit {
  commit: string
  from?: string
  to: string
}

const ADDED: VersionCommit = { commit: RELEASE, to: '1.0.0' }
const RAISED: VersionCommit = { commit: 'raise-commit', from: '1.0.0', to: '1.1.0' }
const LOWERED: VersionCommit = { commit: 'lowering-commit', from: '1.0.0', to: '0.5.0' }

/** What `git log` prints of the commits, newest first. */
function logOf(commits: VersionCommit[]) {
  return commits
    .map(({ commit, from, to }) => {
      const removed = from === undefined ? '' : `-  "version": "${from}",\n`
      const diff = 'diff --git a/libs/a/package.json b/libs/a/package.json\n@@ -3 +3 @@\n'
      return `\0${commit}\n\n${diff}${removed}+  "version": "${to}",`
    })
    .join('\n')
}

interface RepoState {
  /** The committed one when not given. */
  versionNow?: string
  /** Newest first. */
  history?: VersionCommit[]
  /** Added after the first release and before every later commit of the history. */
  changeset?: boolean
  seen?: boolean
}

function statusOf({ history = [ADDED], versionNow = history[0].to, changeset, seen }: RepoState) {
  vi.mocked(getWorkspaces).mockReturnValue([
    createTestWorkspace(WORKSPACE_NAME, 'libs/a', { version: versionNow }),
  ])
  const named: ChangesetNaming[] = [{ file: 'one.md', bump: 'patch', added: CHANGESET_COMMIT }]
  vi.mocked(readChangesets).mockReturnValue(new Map(changeset ? [[WORKSPACE_NAME, named]] : []))
  vi.mocked(getSeenWhy).mockReturnValue(seen ? 'same build' : undefined)
  const oldestFirst = history
    .map(({ commit }) => {
      return commit
    })
    .reverse()
  oldestFirst.splice(1, 0, CHANGESET_COMMIT)
  vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
    const [command, , older, newer] = args
    if (command === 'merge-base' && oldestFirst.indexOf(older) > oldestFirst.indexOf(newer)) {
      throw new Error('not an ancestor')
    }
    const stdout = {
      log: logOf(args.includes('-1') ? history.slice(0, 1) : history),
      // The source file is what changed since the first release
      diff: older === RELEASE ? SRC_FILE : '',
      show: JSON.stringify({ name: WORKSPACE_NAME, version: history[0].to }),
    }[command]
    return { stdout: stdout ?? '' }
  }) as never)
  return getChangesetStatus({ sharedBuildFiles: [SHARED_FILE] })
}

function verdictOf(state: RepoState) {
  return statusOf(state).rows.map((row) => {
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

  it('should not count a version lowered by hand and not committed as a bump', () => {
    expect(verdictOf({ versionNow: '0.5.0' })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ versionNow: '0.5.0', changeset: true })).toEqual(['ok: changeset'])
  })

  it('should count from the release before a commit that lowered the version', () => {
    const history = [LOWERED, ADDED]
    const status = statusOf({ history })
    expect(status.releasedAt).toEqual({ [WORKSPACE_NAME]: RELEASE })
    expect(status.shared).toEqual({ commit: RELEASE, changed: [SRC_FILE] })
    expect(verdictOf({ history })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ history, changeset: true })).toEqual(['ok: changeset'])
  })

  it('should still say bumped for a version raised after a lowering', () => {
    expect(verdictOf({ history: [LOWERED, ADDED], versionNow: '0.6.0' })).toEqual(['ok: bumped by hand'])
    const raisedAgain = { commit: 'raise-commit', from: '0.5.0', to: '0.6.0' }
    expect(verdictOf({ history: [raisedAgain, LOWERED, ADDED], changeset: true })).toEqual(['DOUBLE BUMP'])
  })

  it('should not count a raise that was lowered again as a release, committed or not', () => {
    expect(verdictOf({ history: [RAISED, ADDED], changeset: true })).toEqual(['DOUBLE BUMP'])
    expect(verdictOf({ history: [RAISED, ADDED], versionNow: '1.0.0', changeset: true })).toEqual([
      'ok: changeset',
    ])
    const setBack = { commit: 'lowering-commit', from: '1.1.0', to: '1.0.0' }
    expect(verdictOf({ history: [setBack, RAISED, ADDED], changeset: true })).toEqual(['ok: changeset'])
  })

  it('should count no bump for a version that is missing or not valid semver', () => {
    expect(verdictOf({ versionNow: 'next' })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ versionNow: '' })).toEqual(['NEEDS A CHANGESET'])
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
