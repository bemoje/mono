import type { Plan } from '../types/Plan'
import type { PlannedTask } from '../types/PlannedTask'
import type { TaskDecision } from '../types/TaskDecision'
import assert from 'node:assert'
import { defineTask } from '../defineTask'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatPlan } from '../formatPlan'
import { it } from 'vitest'

const run = () => {}
const plan = (tasks: PlannedTask[], more: Partial<Plan> = {}): Plan => {
  return {
    root: '/repo',
    selection: [],
    isForced: false,
    isFix: false,
    toolArgs: [],
    hasImportGraph: true,
    foldersToEmpty: [],
    refusals: [],
    notes: [],
    tasks,
    ...more,
  }
}
const planned = (
  name: string,
  decision: TaskDecision,
  options: { granularity?: 'file' | 'related' | 'whole'; teardownOf?: string[]; hasInputFiles?: boolean } = {}
): PlannedTask => {
  return {
    task: defineTask({
      name,
      run,
      ...(options.hasInputFiles === false
        ? {}
        : { inputFiles: ['**'], granularity: options.granularity ?? 'whole' }),
    }),
    isNamed: true,
    teardownOf: options.teardownOf ?? [],
    runsAfter: [],
    decision,
  }
}
const skip = (reason: string): TaskDecision => {
  return { kind: 'skip', reason, removedFiles: [] }
}
const runOn = (
  reason: string,
  scope: 'everything' | 'changed',
  files: string[],
  isEverything = scope === 'everything'
): TaskDecision => {
  return { kind: 'run', reason, scope, files, isEverything, changedFiles: files, removedFiles: [] }
}

describe(formatPlan.name, () => {
  it('examples', () => {
    expect(() => {
      const lines = formatPlan(
        plan([
          planned('install', skip('nothing it reads changed')),
          planned('eslint-check', runOn('3 files changed', 'changed', ['a', 'b', 'c']), { granularity: 'file' }),
          planned('prettier-check', runOn('3 files changed', 'changed', ['a', 'b', 'c']), { granularity: 'file' }),
          planned('typecheck', runOn('libs/string/src/strRepeat.ts changed', 'everything', ['a'])),
          planned('test', runOn('5 files affected by 2 changed files', 'changed', ['a', 'b', 'c', 'd', 'e']), {
            granularity: 'related',
          }),
        ])
      )
      assert.deepStrictEqual(lines, [
        'plan: 4 to run, 1 skipped',
        '  install          skipped: nothing it reads changed',
        '  eslint-check     3 files changed',
        '  prettier-check   3 files changed',
        '  typecheck        whole repo: libs/string/src/strRepeat.ts changed',
        '  test             5 files affected by 2 changed files',
      ])
    }).not.toThrow()
  })

  it('should show a group, and count it apart', () => {
    expect(
      formatPlan(
        plan([
          planned('a', runOn('forced', 'everything', [])),
          { ...planned('gate', { kind: 'group', reason: 'a group' }), task: defineTask({ name: 'gate' }) },
        ])
      )
    ).toEqual(['plan: 1 to run, 0 skipped, 1 group', '  a      whole repo: forced', '  gate   group'])
  })

  it('should count the groups', () => {
    const group = (name: string) => {
      return {
        ...planned(name, { kind: 'group', reason: 'a group' }),
        task: defineTask({ name }),
      }
    }
    expect(formatPlan(plan([group('a'), group('b')]))[0]).toBe('plan: 0 to run, 0 skipped, 2 groups')
  })

  it('should say on which files a task that can be narrowed runs everything', () => {
    expect(
      formatPlan(
        plan([
          planned('all', runOn('no pass recorded', 'everything', ['a', 'b']), { granularity: 'file' }),
          planned('some', runOn('forced', 'everything', ['a', 'b'], false), { granularity: 'related' }),
          planned('one', runOn('forced', 'everything', ['a'], false), { granularity: 'related' }),
        ])
      )
    ).toEqual([
      'plan: 3 to run, 0 skipped',
      '  all    all files: no pass recorded',
      '  some   2 files in the selection: forced',
      '  one    1 file in the selection: forced',
    ])
  })

  it("should say that a 'related' task runs on the whole repo when the run has no import graph", () => {
    expect(
      formatPlan(
        plan(
          [
            planned('test', runOn('src/a.ts changed', 'everything', ['a']), { granularity: 'related' }),
            planned('lint', runOn('forced', 'everything', ['a']), { granularity: 'file' }),
          ],
          { hasImportGraph: false }
        )
      )
    ).toEqual([
      'plan: 2 to run, 0 skipped',
      '  test   whole repo, no import graph: src/a.ts changed',
      '  lint   all files: forced',
    ])
  })

  it('should give the reason alone for a task that declares no input files, and for a teardown', () => {
    expect(
      formatPlan(
        plan([
          planned('a', runOn('it declares no input files', 'everything', []), { hasInputFiles: false }),
          planned('stop', runOn('a teardown: never skipped', 'everything', ['x']), { teardownOf: ['server'] }),
        ])
      )
    ).toEqual([
      'plan: 2 to run, 0 skipped',
      '  a      it declares no input files',
      '  stop   a teardown: never skipped',
    ])
  })

  it('should say which folders are emptied first', () => {
    expect(formatPlan(plan([planned('a', skip('x'))], { foldersToEmpty: ['.cache', '.dist/coverage'] }))).toEqual([
      'plan: 0 to run, 1 skipped',
      '  empties first: .cache, .dist/coverage',
      '  a   skipped: x',
    ])
  })

  it('should give the notes of the plan after its tasks', () => {
    const notes = [
      { kind: 'mayRunAgain' as const, task: 'a', writer: 'c', file: 'src/a.ts' },
      { kind: 'matchesNoFile' as const, task: 'a', option: 'inputFiles' as const, glob: 'src/**/*.tx' },
      { kind: 'mayRunAgain' as const, task: 'b', writer: 'c', file: 'src/a.ts' },
    ]
    expect(formatPlan(plan([planned('a', skip('x'))], { notes }))).toEqual([
      'plan: 0 to run, 1 skipped',
      '  a   skipped: x',
      '  note: the inputFiles glob src/**/*.tx of a matches no file',
      '  may run again, when a task after them rewrites what they read: a, b',
    ])
  })

  it('should warn in a line of its own of each task put before tasks that write what it reads, last, and say what to do', () => {
    const notes = [
      { kind: 'runsBeforeWriters' as const, task: 'a', writers: ['b'], file: 'src/a.ts' },
      { kind: 'mayRunAgain' as const, task: 'a', writer: 'b', file: 'src/a.ts' },
      { kind: 'runsBeforeWriters' as const, task: 'c', writers: ['d'], file: 'src/c.ts' },
      { kind: 'matchesNoFile' as const, task: 'a', option: 'inputFiles' as const, glob: 'src/**/*.tx' },
    ]
    expect(formatPlan(plan([planned('a', skip('x'))], { notes }))).toEqual([
      'plan: 0 to run, 1 skipped',
      '  a   skipped: x',
      '  note: the inputFiles glob src/**/*.tx of a matches no file',
      '  may run again, when a task after them rewrites what they read: a',
      '  warning: a runs before b, which writes what it reads (src/a.ts): if a must come last, declare the order with dependsOn or after',
      '  warning: c runs before d, which writes what it reads (src/c.ts): if c must come last, declare the order with dependsOn or after',
    ])
  })

  it('should say writes for one writer and write for several', () => {
    const notes = [{ kind: 'runsBeforeWriters' as const, task: 'a', writers: ['b', 'c'], file: 'src/a.ts' }]
    expect(formatPlan(plan([], { notes }))).toEqual([
      'plan: 0 to run, 0 skipped',
      '  warning: a runs before b, c, which write what it reads (src/a.ts): if a must come last, declare the order with dependsOn or after',
    ])
  })

  it('should say why a run is refused', () => {
    expect(formatPlan(plan([], { refusals: ['two tasks are named a', 'a cycle: a -> b -> a (...)'] }))).toEqual([
      'refused:',
      '  two tasks are named a',
      '  a cycle: a -> b -> a (...)',
    ])
  })

  it('should give one line for a plan of nothing', () => {
    expect(formatPlan(plan([]))).toEqual(['plan: 0 to run, 0 skipped'])
  })
})
