import type { DefinedSubtask } from '../works/workDefinition'
import { workCommit } from './helpers/fixtures'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { workSubtasks } from '../works/workSubtasks'
import { valuesOf } from './helpers/assertions'

describe(workSubtasks.name, () => {
  const subtasks: DefinedSubtask[] = [1, 2, 3].map((n) => {
    return { n, title: `t${n}`, kind: 'build', model: 'opus' }
  })
  const definition = { subtasks }
  const DONE = '2026-12-01T10:00:00Z'

  it('marks done as done says, now for the first not done while an agent of no subtask works, else to do', () => {
    const commits = [workCommit('a', 1, ['x.ts']), workCommit('b', 1, ['x.ts', 'y.ts']), workCommit('c', 'none')]
    const done = [DONE, undefined, DONE]
    const states = (runningRoles: string[]) => {
      return valuesOf(workSubtasks(definition, { done, commits, runningRoles }), 'state')
    }
    expect(states(['implementer'])).toEqual(['done', 'now', 'done'])
    expect(states([])).toEqual(['done', 'todo', 'done'])
    expect(workSubtasks(definition, { done, commits, runningRoles: [] })[0]?.files).toEqual(['x.ts', 'y.ts'])
  })

  it('marks now, not done, a subtask that the role of an agent running names', () => {
    const states = (roles: string[]) => {
      const done = [DONE, DONE, undefined]
      return valuesOf(workSubtasks(definition, { done, commits: [], runningRoles: roles }), 'state')
    }
    expect(states(['subtask-1'])).toEqual(['now', 'done', 'todo'])
    expect(states(['subtask-2', 'reviewer'])).toEqual(['done', 'now', 'now'])
    expect(states(['subtask-9', 'subtask-x'])).toEqual(['done', 'done', 'now'])
  })
})
