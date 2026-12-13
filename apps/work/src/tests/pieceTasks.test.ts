import { WRITTEN_AT } from './helpers/fixtures'
import { pieceCommit } from './helpers/fixtures'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { pieceTasks } from '../pieces/pieceTasks'
import { storedEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'

describe(pieceTasks.name, () => {
  const tasks = [1, 2, 3].map((n) => {
    return { n, title: `t${n}`, steps: [] }
  })

  it('marks done by a commit or a task-done, now for the first not done while an agent works, else to do; gives only its own', () => {
    const commits = [
      pieceCommit('a', 1, ['x.ts']),
      pieceCommit('b', 1, ['x.ts', 'y.ts']),
      pieceCommit('c', 'none'),
    ]
    const work = { commits, events: [storedEvent('e', WRITTEN_AT, { type: 'task-done', task: 3 })] }
    expect(
      valuesOf(pieceTasks({ tasks, own: undefined }, { ...work, rolesAtWork: ['implementer'] }), 'state')
    ).toEqual(['done', 'now', 'done'])
    expect(valuesOf(pieceTasks({ tasks, own: undefined }, { ...work, rolesAtWork: [] }), 'state')).toEqual([
      'done',
      'todo',
      'done',
    ])
    expect(pieceTasks({ tasks, own: undefined }, { ...work, rolesAtWork: ['implementer'] })[0]?.files).toEqual([
      'x.ts',
      'y.ts',
    ])
    expect(valuesOf(pieceTasks({ tasks, own: [2] }, { commits: [], events: [], rolesAtWork: [] }), 'n')).toEqual([
      2,
    ])
  })

  it('marks now, not done, a task that the role of an agent at work names: task-N, or tasks-N-M', () => {
    const work = { commits: [pieceCommit('a', 1), pieceCommit('b', 2)], events: [] }
    const states = (roles: string[]) => {
      return valuesOf(pieceTasks({ tasks, own: undefined }, { ...work, rolesAtWork: roles }), 'state')
    }
    expect(states(['task-1'])).toEqual(['now', 'done', 'todo'])
    expect(states(['tasks-2-3'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-2', 'reviewer'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-9', 'tasks-3-1', 'task-x'])).toEqual(['done', 'done', 'now'])
  })
})
