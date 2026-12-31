import { ExecaSyncError } from '@bemoje/run/ExecaSyncError'
import type { ChangesetStatus } from '../../../src/lib/changeset/ChangesetStatus'
import type { ChangesetNaming } from '../../../src/lib/changeset/ChangesetNaming'
import type { SeenMarks } from '../../../src/lib/changeset/SeenMarks'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getChangesetStatus } from '../../../src/lib/changeset/getChangesetStatus'
import { getSeenWhy } from '../../../src/lib/changeset/getSeenWhy'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { readChangesets } from '../../../src/lib/changeset/readChangesets'
import { readSeenMarks } from '../../../src/lib/changeset/readSeenMarks'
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
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../../src/lib/changeset/getSeenWhy')
vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mock('../../../src/lib/changeset/readChangesets')
vi.mock('../../../src/lib/changeset/readSeenMarks', () => {
  return {
    readSeenMarks: vi.fn(() => {
      return {}
    }),
  }
})
vi.mock('../../../src/repo/files/hashOfFile', () => {
  return {
    hashOfFile: () => {
      return HASH_NOW
    },
  }
})

const HASH_NOW = 'hash-now'
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
const RELEASE = 'release-commit'
const CHANGESET_COMMIT = 'changeset-commit'
const SRC_FILE = 'libs/a/src/a.ts'
const SHARED_FILE = 'tsconfig.json'
const WORKSPACE_NAME = '@fix/a'

/** A commit that changed the version line of the workspace. It added the package.json when there is no `from`. */
type VersionCommit = {
  commit: string
  from?: string
  to: string
}

const ADDED: Readonly<VersionCommit> = { commit: 'adding-commit', to: '0.0.1' }
const RELEASED: Readonly<VersionCommit> = { commit: RELEASE, from: '0.0.1', to: '1.0.0' }
const RAISED: Readonly<VersionCommit> = { commit: 'raise-commit', from: '1.0.0', to: '1.1.0' }
/** To above the release: the raise before it was never released. */
const LOWERED: Readonly<VersionCommit> = { commit: 'lowering-commit', from: '1.1.0', to: '1.0.5' }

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

type RepoState = {
  /** The committed one when not given. */
  versionNow?: string
  /** Newest first. */
  history?: VersionCommit[]
  /** Added after the first release and before every later commit of the history. */
  changeset?: boolean
  seen?: boolean
}

function statusOf({ history = [RELEASED], versionNow = history[0].to, changeset, seen }: RepoState) {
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
      throw new ExecaSyncError()
    }
    const stdout = {
      log: logOf(args.includes('-1') ? history.slice(0, 1) : history),
      // The source file is what changed since the first release, and what there is in all
      diff: older === RELEASE || older === EMPTY_TREE ? SRC_FILE : '',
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
    const history = [LOWERED, RAISED, RELEASED]
    const status = statusOf({ history })
    expect(status.releasedAt).toEqual({ [WORKSPACE_NAME]: RELEASE })
    expect(status.shared).toEqual({ commit: RELEASE, changed: [SRC_FILE] })
    expect(verdictOf({ history })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ history, changeset: true })).toEqual(['ok: changeset'])
  })

  it('should still say bumped for a version raised after a lowering', () => {
    const history = [LOWERED, RAISED, RELEASED]
    expect(verdictOf({ history, versionNow: '1.0.6' })).toEqual(['ok: bumped by hand'])
    const raisedAgain = { commit: 'second-raise-commit', from: '1.0.5', to: '1.0.6' }
    expect(verdictOf({ history: [raisedAgain, ...history], changeset: true })).toEqual(['DOUBLE BUMP'])
  })

  it('should not count a raise that was lowered again as a release, committed or not', () => {
    expect(verdictOf({ history: [RAISED, RELEASED], changeset: true })).toEqual(['DOUBLE BUMP'])
    expect(verdictOf({ history: [RAISED, RELEASED], versionNow: '1.0.0', changeset: true })).toEqual([
      'ok: changeset',
    ])
    const setBack = { commit: 'lowering-commit', from: '1.1.0', to: '1.0.0' }
    expect(verdictOf({ history: [setBack, RAISED, RELEASED], changeset: true })).toEqual(['ok: changeset'])
  })

  it('should count a workspace that was never released as unreleased from the commit that added it', () => {
    const history = [ADDED]
    expect(statusOf({ history }).releasedAt).toEqual({ [WORKSPACE_NAME]: '' })
    expect(statusOf({ history }).shared).toBeUndefined()
    expect(verdictOf({ history })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ history, changeset: true })).toEqual(['ok: changeset'])
  })

  it('should count no bump for a version that is missing or not valid semver', () => {
    expect(verdictOf({ versionNow: 'next' })).toEqual(['NEEDS A CHANGESET'])
    expect(verdictOf({ versionNow: '' })).toEqual(['NEEDS A CHANGESET'])
  })

  it('should say ok: seen for a workspace whose changed files a mark covers', () => {
    expect(verdictOf({ seen: true })).toEqual(['ok: seen'])
  })

  it('should take no mark and no release for a workspace from what every object has', () => {
    vi.mocked(getWorkspaces).mockReturnValue([
      createTestWorkspace('constructor', 'libs/constructor', { version: '1.0.0', private: true }),
      createTestWorkspace('toString', 'apps/x', {
        version: '1.0.0',
        devDependencies: { constructor: 'workspace:^' },
      }),
    ])
    vi.mocked(readChangesets).mockReturnValue(new Map())
    vi.mocked(getSeenWhy).mockReturnValue(undefined)
    vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
      const stdout = {
        log: logOf([RELEASED]),
        diff: 'libs/constructor/src/a.ts',
        show: JSON.stringify({
          name: 'toString',
          version: '1.0.0',
          devDependencies: { constructor: 'workspace:^' },
        }),
      }[args[0]]
      return { stdout: stdout ?? '' }
    }) as never)
    const [row] = getChangesetStatus({ sharedBuildFiles: [] }).rows
    expect(row.unreleased.bundled).toEqual([{ lib: 'libs/constructor', files: 1, dependencies: false }])
    expect(vi.mocked(getSeenWhy)).toHaveBeenLastCalledWith([], [], RELEASE, expect.anything())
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

  it('should ask for a changeset for a changed file that devkit.build.copy names, however it is written', () => {
    for (const entry of ['x.json', './x.json', './data/../x.json']) {
      const packageJson = { version: '1.0.0', devkit: { build: { copy: [entry] } } }
      vi.mocked(getWorkspaces).mockReturnValue([createTestWorkspace(WORKSPACE_NAME, 'apps/x', packageJson)])
      vi.mocked(readChangesets).mockReturnValue(new Map())
      vi.mocked(getSeenWhy).mockReturnValue(undefined)
      vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
        const stdout = {
          log: logOf([RELEASED]),
          diff: 'apps/x/x.json',
          show: JSON.stringify({ name: WORKSPACE_NAME, ...packageJson }),
        }[args[0]]
        return { stdout: stdout ?? '' }
      }) as never)
      const [row] = getChangesetStatus({ sharedBuildFiles: [] }).rows
      expect(row).toMatchObject({ verdict: 'NEEDS A CHANGESET', unreleased: { ownFiles: ['x.json'] } })
    }
  })

  it('should not ask git for a file that devkit.build.copy names outside the directory, and report it', () => {
    const packageJson = { version: '1.0.0', devkit: { build: { copy: ['../x.json', '../../../x.json'] } } }
    vi.mocked(getWorkspaces).mockReturnValue([createTestWorkspace(WORKSPACE_NAME, 'apps/x', packageJson)])
    vi.mocked(readChangesets).mockReturnValue(new Map())
    const asked: string[] = []
    vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
      asked.push(...args)
      return { stdout: '' }
    }) as never)
    const { problems } = getChangesetStatus({ sharedBuildFiles: [] })
    expect(asked.join()).not.toContain('x.json')
    expect(
      problems.map(({ key }) => {
        return key
      })
    ).toEqual(['devkit.build.copy', 'devkit.build.copy'])
  })

  describe('of an app that carries a lib', () => {
    const APP_NAME = 'fix-app'
    const APP_FILE = 'apps/x/src/x.ts'
    const LIB_RELEASE = 'lib-release-commit'

    /** The row of the app after the `changed` files changed since its release. */
    async function appRowOf(state: { changed: string[]; marks?: SeenMarks; changedBetweenReleases?: string[] }) {
      vi.mocked(getWorkspaces).mockReturnValue([
        createTestWorkspace(WORKSPACE_NAME, 'libs/a', { version: '1.0.0' }),
        createTestWorkspace(APP_NAME, 'apps/x', {
          version: '1.0.0',
          devDependencies: { [WORKSPACE_NAME]: '1.0.0' },
        }),
      ])
      vi.mocked(readChangesets).mockReturnValue(new Map())
      vi.mocked(readSeenMarks).mockReturnValueOnce(state.marks ?? {})
      const actual = await vi.importActual<{ getSeenWhy: typeof getSeenWhy }>(
        '../../../src/lib/changeset/getSeenWhy'
      )
      vi.mocked(getSeenWhy).mockImplementation(actual.getSeenWhy)
      vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
        const isOfApp = args.includes('apps/x/package.json')
        const stdout = {
          log: logOf([{ ...RELEASED, commit: isOfApp ? RELEASE : LIB_RELEASE }]),
          diff:
            args.includes(LIB_RELEASE) && args.includes(RELEASE) ? state.changedBetweenReleases : state.changed,
          show: JSON.stringify({
            name: APP_NAME,
            version: '1.0.0',
            devDependencies: { [WORKSPACE_NAME]: '1.0.0' },
          }),
        }[args[0]]
        return { stdout: Array.isArray(stdout) ? stdout.join('\n') : (stdout ?? '') }
      }) as never)
      return getChangesetStatus({ sharedBuildFiles: [] }).rows.find((row) => {
        return row.name === APP_NAME
      })
    }

    const markOf = (file: string, since: string, hash = HASH_NOW) => {
      return [{ since, files: { [file]: hash }, why: 'same build' }]
    }

    it('should need nothing when marks of the lib cover all that changed of it', async () => {
      const marks = { [WORKSPACE_NAME]: markOf(SRC_FILE, LIB_RELEASE) }
      expect(await appRowOf({ changed: [SRC_FILE], marks })).toBeUndefined()
    })

    it('should need a rebundle for a file of the lib with no mark, or one that changed after its mark', async () => {
      const needsRebundle = { verdict: 'NEEDS A CHANGESET', bundleOnly: true }
      expect(await appRowOf({ changed: [SRC_FILE] })).toMatchObject(needsRebundle)
      const oldMarks = { [WORKSPACE_NAME]: markOf(SRC_FILE, LIB_RELEASE, 'hash-then') }
      expect(await appRowOf({ changed: [SRC_FILE], marks: oldMarks })).toMatchObject(needsRebundle)
      const marks = { [WORKSPACE_NAME]: markOf(SRC_FILE, LIB_RELEASE) }
      const row = await appRowOf({ changed: [SRC_FILE, 'libs/a/src/b.ts'], marks })
      expect(row).toMatchObject(needsRebundle)
      expect(row?.unreleased.bundled).toEqual([{ lib: 'libs/a', files: 1, dependencies: false }])
    })

    it('should need a rebundle for a marked file that also changed between the releases of the app and the lib', async () => {
      const marks = { [WORKSPACE_NAME]: markOf(SRC_FILE, LIB_RELEASE) }
      const row = await appRowOf({ changed: [SRC_FILE], marks, changedBetweenReleases: [SRC_FILE] })
      expect(row).toMatchObject({ verdict: 'NEEDS A CHANGESET', bundleOnly: true })
    })

    it('should need only a rebundle when marks cover its own changes, and more than that when they do not', async () => {
      const changed = [APP_FILE, SRC_FILE]
      const marks = { [APP_NAME]: markOf(APP_FILE, RELEASE) }
      expect(await appRowOf({ changed, marks })).toMatchObject({ verdict: 'NEEDS A CHANGESET', bundleOnly: true })
      expect(await appRowOf({ changed })).toMatchObject({ verdict: 'NEEDS A CHANGESET', bundleOnly: false })
      expect(await appRowOf({ changed: [APP_FILE], marks })).toMatchObject({ verdict: 'ok: seen' })
    })
  })

  it('should count a changed example file of a lib as a change of the lib, and not of an app that bundles it', () => {
    const exampleFile = 'libs/a/examples/a.example.ts'
    vi.mocked(getWorkspaces).mockReturnValue([
      createTestWorkspace(WORKSPACE_NAME, 'libs/a', { version: '1.0.0' }),
      createTestWorkspace('fix-app', 'apps/x', {
        version: '1.0.0',
        devDependencies: { [WORKSPACE_NAME]: '1.0.0' },
      }),
    ])
    vi.mocked(readChangesets).mockReturnValue(new Map())
    vi.mocked(getSeenWhy).mockReturnValue(undefined)
    vi.mocked(runProgramSync).mockImplementation(((_program: string, args: string[]) => {
      // As git, only what is in the directories asked for
      const changed = [exampleFile, 'libs/a/examples/notes.md'].filter((file) => {
        return args.some((arg) => {
          return arg.endsWith('/') && file.startsWith(arg)
        })
      })
      const stdout = {
        'log': logOf([RELEASED]),
        'diff': changed.join('\n'),
        'ls-files': 'libs/b/examples/b.example.ts',
        'show': JSON.stringify(
          args[1].includes('apps/x')
            ? { name: 'fix-app', version: '1.0.0', devDependencies: { [WORKSPACE_NAME]: '1.0.0' } }
            : { name: WORKSPACE_NAME, version: '1.0.0' }
        ),
      }[args[0]]
      return { stdout: stdout ?? '' }
    }) as never)
    const { rows } = getChangesetStatus({ sharedBuildFiles: [] })
    expect(
      rows.map(({ name, verdict, unreleased }) => {
        return { name, verdict, ownExamples: unreleased.ownExamples }
      })
    ).toEqual([{ name: WORKSPACE_NAME, verdict: 'NEEDS A CHANGESET', ownExamples: [exampleFile] }])
  })

  it('should give rows', () => {
    expectTypeOf(getChangesetStatus).returns.toEqualTypeOf<ChangesetStatus>()
  })
})
