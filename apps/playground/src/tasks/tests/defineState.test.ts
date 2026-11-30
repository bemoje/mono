import type { State } from '../../../../tools/tasks/defineState'
import { defineState } from '../../../../tools/tasks/defineState'
import { defineTask } from '../../../../tools/tasks/task'
/**
 * A state (tools/tasks/defineState.ts) and what a task says of it: the three kinds, a judgement of a reported change
 * (`whenChanged`), a report (`reportStateChange`, tools/tasks/runningTask.ts) checked by the compiler against the
 * state's type, and the two stop facts as the queue's stop mode (tools/tasks/execute.ts). The type tests are
 * `expectTypeOf` and `@ts-expect-error` lines: `task check` (tsc) fails when a wrong one compiles.
 */
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isState } from '../../../../tools/tasks/defineState'
import { it } from 'vitest'
import { reportStateChange } from '../../../../tools/tasks/runningTask'
import { runAsTask } from '../../../../tools/tasks/runningTask'
import { stopModeOf } from '../../../../tools/tasks/execute'
import { toStateReadings } from '../../../../tools/tasks/defineState'
import { whenChanged } from '../../../../tools/tasks/defineState'

const usersTable = defineState<{ changedRowCount: number }>('database.users', {
  fingerprint: () => 'seed 2026-11-27',
})
const searchCache = defineState<{ rebuiltIndexNames: string[] }>('cache.search', { isChangedOnlyByTasks: true })
const publishedRates = defineState('rates.published')

describe('a state', () => {
  it('is of the kind its definition says, the third by default', async () => {
    expect([usersTable.kind, searchCache.kind, publishedRates.kind]).toEqual([
      'withFingerprint',
      'changedOnlyByTasks',
      'cannotBeChecked',
    ])
    expect(await usersTable.takeFingerprint?.()).toBe('seed 2026-11-27')
    expect(searchCache.takeFingerprint).toBeUndefined()
    expect(isState(usersTable)).toBe(true)
    expect(isState({ name: 'database.users' })).toBe(false)
    expectTypeOf(usersTable).toEqualTypeOf<State<{ changedRowCount: number }>>()
  })

  it('refuses a kind with both a fingerprint and the promise that only tasks change it', () => {
    // @ts-expect-error a state is of one kind
    defineState('both', { fingerprint: () => 'x', isChangedOnlyByTasks: true })
  })

  it('is read alone or with a judgement, which is asked of a reported change typed as the state says', () => {
    const [alone, judged] = toStateReadings([
      usersTable,
      whenChanged(searchCache, (change) => {
        expectTypeOf(change).toEqualTypeOf<{ rebuiltIndexNames: string[] }>()
        return change.rebuiltIndexNames.includes('berths')
      }),
    ])
    expect(alone).toEqual({ state: usersTable, isReportedChangeRelevant: undefined })
    expect(judged?.isReportedChangeRelevant?.({ rebuiltIndexNames: ['berths'] })).toBe(true)
    expect(judged?.isReportedChangeRelevant?.({ rebuiltIndexNames: ['guests'] })).toBe(false)
    // @ts-expect-error a judgement's change is the state's type: it has no field rows
    whenChanged(usersTable, (change: { rows: number }) => change.rows > 0)
  })

  it('is declared by a task as a state, never as anything else', () => {
    defineTask('file:///repo/tasks/seedUsers.ts', {
      description: 'x',
      run: () => undefined,
      changesState: [usersTable],
      readsState: [searchCache, whenChanged(usersTable, (change) => change.changedRowCount > 0)],
    })
    defineTask('file:///repo/tasks/wrong.ts', {
      description: 'x',
      run: () => undefined,
      // @ts-expect-error a state, not its name
      readsState: ['database.users'],
    })
  })
})

describe('a report of a change', () => {
  it('is checked against the state, and reaches the running task', () => {
    const reports: unknown[] = []
    runAsTask(
      {
        stopSignal: new AbortController().signal,
        reportStateChange: (stateName, change) => reports.push([stateName, change]),
      },
      () => reportStateChange(usersTable, { changedRowCount: 12 })
    )
    expect(reports).toEqual([['database.users', { changedRowCount: 12 }]])
    // Outside a run it does nothing
    reportStateChange(usersTable, { changedRowCount: 1 })
    // @ts-expect-error the state's change has no field rows
    reportStateChange(usersTable, { rows: 12 })
    // @ts-expect-error a change is plain data: a Date does not cross from a worker
    defineState<{ when: Date }>('dated')
  })
})

describe('the two stop facts', () => {
  it('become the queue stop modes: waited for, signal then ended, ended at once, signal then waited for', () => {
    expect(stopModeOf({ listensToStopSignal: false, isSafeToKill: false })).toBe('wait')
    expect(stopModeOf({ listensToStopSignal: true, isSafeToKill: true })).toBe('signal')
    expect(stopModeOf({ listensToStopSignal: false, isSafeToKill: true })).toBe('kill')
    expect(stopModeOf({ listensToStopSignal: true, isSafeToKill: false })).toBe('signalAndWait')
  })
})
