import type { ActionReason } from '../../../../tools/tasks/reasons'
import type { InclusionReason } from '../../../../tools/tasks/reasons'
/**
 * The short text of a reason (tools/tasks/reasons.ts): what each kind of action reason prints, the cause decided at an
 * invocation's turn that follows it, and why an invocation is in the run, grouped by kind.
 */
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatAge } from '../../../../tools/tasks/duration'
import { formatInclusionReasons } from '../../../../tools/tasks/reasons'
import { formatReason } from '../../../../tools/tasks/reasons'
import { it } from 'vitest'

const PASSED_AT_MS = 1_795_788_495_979

describe('the short text of an action reason', () => {
  it.each<[string, ActionReason, string]>([
    [
      'unchanged',
      {
        kind: 'unchanged',
        passedAtMs: PASSED_AT_MS,
        checkedAtMs: PASSED_AT_MS + 20_400,
        hasIrrelevantStateChanges: false,
      },
      'unchanged, passed 20 s ago',
    ],
    [
      'unchanged, with changes judged irrelevant',
      {
        kind: 'unchanged',
        passedAtMs: PASSED_AT_MS,
        checkedAtMs: PASSED_AT_MS + 20_400,
        hasIrrelevantStateChanges: true,
      },
      'unchanged, passed 20 s ago (state changes judged irrelevant)',
    ],
    ['forced', { kind: 'forced' }, 'forced'],
    ['neverPassed', { kind: 'neverPassed' }, 'no pass recorded'],
    [
      'inputFileChanged, one file',
      { kind: 'inputFileChanged', filePath: 'src/a.ts', otherChangedFileCount: 0 },
      'input changed: src/a.ts',
    ],
    [
      'inputFileChanged, more files',
      { kind: 'inputFileChanged', filePath: 'src/a.ts', otherChangedFileCount: 2 },
      'input changed: src/a.ts +2',
    ],
    [
      'inputFileChanged, written in this run',
      { kind: 'inputFileChanged', filePath: 'out/count.txt', otherChangedFileCount: 0, writtenBy: 'sneakyCount' },
      'input changed: out/count.txt by sneakyCount',
    ],
    ['stateChanged', { kind: 'stateChanged', stateName: 'database.seed' }, 'state changed: database.seed'],
    [
      'stateChanged, with who changed it',
      { kind: 'stateChanged', stateName: 'database.seed', changedBy: 'seedDatabase' },
      'state changed: database.seed by seedDatabase',
    ],
    [
      'stateChangedMoreThanRecorded',
      { kind: 'stateChangedMoreThanRecorded', stateName: 'database.seed' },
      'state changed: database.seed (more changes than recorded)',
    ],
    ['repositoryChanged', { kind: 'repositoryChanged' }, 'repository changed'],
    ['dependencyChanged', { kind: 'dependencyChanged' }, 'dependency changed'],
    ['outputFileChanged', { kind: 'outputFileChanged', filePath: 'dist/a.js' }, 'output changed: dist/a.js'],
    [
      'stateCannotBeChecked',
      { kind: 'stateCannotBeChecked', stateName: 'site.production', access: 'reads' },
      'cannot check state: site.production',
    ],
    [
      'repositoryCannotBeChecked',
      { kind: 'repositoryCannotBeChecked', whyUnavailable: '/tmp/x is not in a git checkout' },
      'cannot check repository: /tmp/x is not in a git checkout',
    ],
    ['notChecked', { kind: 'notChecked' }, 'not checked'],
    [
      'conditionSaidNo',
      { kind: 'conditionSaidNo', dependentDisplayNames: ['deploy 1.2', 'deploy 1.3'] },
      'condition said no (for deploy 1.2, deploy 1.3)',
    ],
  ])('%s', (_name, reason, text) => {
    expect(formatReason(reason)).toBe(text)
  })

  it('says the cause decided at its turn after the reason', () => {
    const unchanged: ActionReason = {
      kind: 'unchanged',
      passedAtMs: PASSED_AT_MS,
      checkedAtMs: PASSED_AT_MS + 20_000,
      hasIrrelevantStateChanges: false,
    }
    expect(
      formatReason(unchanged, { kind: 'earlierInvocationMayRun', displayName: 'buildSite', edgeKind: 'dependsOn' })
    ).toBe('unchanged, passed 20 s ago, unless buildSite runs')
    expect(
      formatReason(unchanged, {
        kind: 'earlierInvocationMayRun',
        displayName: 'buildSite',
        edgeKind: 'writesWhatItReads',
      })
    ).toBe('unchanged, passed 20 s ago, unless buildSite runs')
    expect(formatReason(unchanged, { kind: 'fingerprintsTakenAtTurn', stateNames: ['database.schema'] })).toBe(
      'unchanged, passed 20 s ago, unless database.schema changed'
    )
  })

  it('says an age in one whole unit', () => {
    expect([999, 20_400, 12 * 60_000 + 5_000, 3 * 3_600_000, 50 * 3_600_000].map(formatAge)).toEqual([
      '0 s',
      '20 s',
      '12 min',
      '3 h',
      '2 d',
    ])
  })
})

describe('the short text of why an invocation is in the run', () => {
  const dependencyOf = (displayName: string, isConditional = false): InclusionReason => ({
    kind: 'dependencyOf',
    displayName,
    isConditional,
  })

  it('says each kind', () => {
    expect(formatInclusionReasons([dependencyOf('generateAll')])).toBe('for generateAll')
    expect(formatInclusionReasons([dependencyOf('deploy 1.2', true)])).toBe('for deploy 1.2 (conditional)')
    expect(formatInclusionReasons([{ kind: 'runsBefore', displayName: 'deploy' }])).toBe('before deploy')
    expect(formatInclusionReasons([{ kind: 'runsAfter', displayName: 'deploy' }])).toBe('after deploy')
    expect(formatInclusionReasons([{ kind: 'runsAfterEvenOnFailure', displayName: 'deploy' }])).toBe(
      'after deploy ends'
    )
    expect(
      formatInclusionReasons([
        { kind: 'readsStateChangedBy', displayName: 'seedDatabase', stateName: 'database.seed' },
      ])
    ).toBe('after seedDatabase (database.seed)')
    expect(formatInclusionReasons([{ kind: 'readsFileWrittenBy', displayName: 'build', files: 'dist/**' }])).toBe(
      'after build (dist/**)'
    )
    expect(formatInclusionReasons([{ kind: 'namedByHook' }])).toBe('named by a hook')
    expect(formatInclusionReasons([])).toBe('')
  })

  it('groups the reasons of one kind, the first three named and the rest counted', () => {
    expect(formatInclusionReasons(['a', 'b', 'c'].map((name) => dependencyOf(name)))).toBe('for a, b, c')
    expect(formatInclusionReasons(['a', 'b', 'c', 'd', 'e'].map((name) => dependencyOf(name)))).toBe(
      'for a, b, c +2'
    )
  })

  it('keeps groups of different kinds apart, in the order their first reason came', () => {
    expect(
      formatInclusionReasons([
        dependencyOf('generateAll'),
        { kind: 'readsStateChangedBy', displayName: 'seedDatabase', stateName: 'database.seed' },
        dependencyOf('deploy', true),
        dependencyOf('writeSecurityDocs'),
        { kind: 'runsAfterEvenOnFailure', displayName: 'deploy 1.2' },
        { kind: 'runsAfterEvenOnFailure', displayName: 'deploy 1.3' },
      ])
    ).toBe(
      'for generateAll, writeSecurityDocs; after seedDatabase (database.seed); for deploy (conditional); after deploy 1.2, deploy 1.3 ends'
    )
  })
})
