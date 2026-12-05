import type { Plan } from '../types/Plan'
import type { RunReport } from '../types/RunReport'
import type { TaskRunReport } from '../types/TaskRunReport'
import assert from 'node:assert'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { formatRunReport } from '../formatRunReport'
import { it } from 'vitest'

const plan: Plan = {
  root: '/repo',
  selection: [],
  isForced: false,
  isFix: false,
  toolArgs: [],
  hasImportGraph: false,
  foldersToEmpty: [],
  refusals: [],
  notes: [],
  tasks: [],
}
const task = (name: string, state: TaskRunReport['state'], reason?: string): TaskRunReport => {
  return {
    name,
    state,
    ...(reason === undefined ? {} : { reason }),
    rerunCount: 0,
  }
}
const report = (tasks: TaskRunReport[], more: Partial<RunReport> = {}): RunReport => {
  return {
    plan,
    isPassed: false,
    tasks,
    leftRunning: [],
    notes: [],
    ...more,
  }
}

describe(formatRunReport.name, () => {
  it('examples', () => {
    expect(() => {
      const lines = formatRunReport(
        report([
          task('install', 'skipped', 'nothing it reads changed'),
          task('prettier-check', 'passed'),
          task('eslint-check', 'failed', '3 problems'),
          task('typecheck', 'stopped', 'the run stopped: eslint-check failed'),
          task('platform-check', 'passed'),
          task('test', 'not run', 'the run stopped: eslint-check failed'),
        ])
      )
      assert.deepStrictEqual(lines, [
        'passed (2): prettier-check, platform-check',
        'skipped (1): install',
        'failed (1): eslint-check',
        '  eslint-check: 3 problems',
        'stopped (1): typecheck',
        'not run (1): test',
      ])
    }).not.toThrow()
  })

  it('should give the first line of why a task failed, and nothing for one without a reason', () => {
    expect(
      formatRunReport(report([task('a', 'failed', 'took longer than 30 s\nmore'), task('b', 'failed')]))
    ).toEqual(['failed (2): a, b', '  a: took longer than 30 s'])
  })

  it('should say why the run was ended or stopped, and what was left running', () => {
    expect(
      formatRunReport(
        report([task('a', 'stopped')], {
          fatalReason: 'a would be invalidated a second time',
          stopReason: 'it was asked to stop',
          leftRunning: ['a'],
        })
      )
    ).toEqual([
      'stopped (1): a',
      'ended: a would be invalidated a second time',
      'stopped: it was asked to stop',
      'left running (1): a',
    ])
  })

  it('should give the notes of the run', () => {
    const notes = [{ kind: 'readBeforeWritten' as const, reader: 'lint', writer: 'fix', file: 'src/a.ts' }]
    expect(formatRunReport(report([task('lint', 'passed'), task('fix', 'passed')], { notes }))).toEqual([
      'passed (2): lint, fix',
      'note: fix wrote src/a.ts after lint had read it, as declared: lint sees the change at its next run',
    ])
  })

  it('should say why the run was refused', () => {
    expect(formatRunReport(report([], { plan: { ...plan, refusals: ['two tasks are named a'] } }))).toEqual([
      'refused:',
      '  two tasks are named a',
    ])
  })

  it('should give nothing for a run of no tasks', () => {
    expect(formatRunReport(report([]))).toEqual([])
  })
})
