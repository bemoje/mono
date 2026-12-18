import { WRITTEN_AT } from './helpers/fixtures'
import { workCommit } from './helpers/fixtures'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { workSubtasks } from '../works/workSubtasks'
import { storedEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'

describe(workSubtasks.name, () => {
  const subtasks = [1, 2, 3].map((n) => {
    return { n, title: `t${n}`, steps: [] }
  })

  it('marks done by a commit or a task-done, now for the first not done while an agent works, else to do; gives only its own', () => {
    const commits = [workCommit('a', 1, ['x.ts']), workCommit('b', 1, ['x.ts', 'y.ts']), workCommit('c', 'none')]
    const work = { commits, events: [storedEvent('e', WRITTEN_AT, { type: 'task-done', task: 3 })] }
    expect(
      valuesOf(workSubtasks({ subtasks, own: undefined }, { ...work, runningRoles: ['implementer'] }), 'state')
    ).toEqual(['done', 'now', 'done'])
    expect(valuesOf(workSubtasks({ subtasks, own: undefined }, { ...work, runningRoles: [] }), 'state')).toEqual([
      'done',
      'todo',
      'done',
    ])
    expect(
      workSubtasks({ subtasks, own: undefined }, { ...work, runningRoles: ['implementer'] })[0]?.files
    ).toEqual(['x.ts', 'y.ts'])
    expect(
      valuesOf(workSubtasks({ subtasks, own: [2] }, { commits: [], events: [], runningRoles: [] }), 'n')
    ).toEqual([2])
  })

  it('marks now, not done, a subtask that the role of an agent running names: task-N, or tasks-N-M', () => {
    const work = { commits: [workCommit('a', 1), workCommit('b', 2)], events: [] }
    const states = (roles: string[]) => {
      return valuesOf(workSubtasks({ subtasks, own: undefined }, { ...work, runningRoles: roles }), 'state')
    }
    expect(states(['task-1'])).toEqual(['now', 'done', 'todo'])
    expect(states(['tasks-2-3'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-2', 'reviewer'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-9', 'tasks-3-1', 'task-x'])).toEqual(['done', 'done', 'now'])
  })
})
