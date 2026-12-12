import type { PlanTask } from '../pieces/planTasks'
import type { TaskCommit } from '../pieces/taskState'
import { commitsOf } from '../pieces/taskState'
import { commitsWithNoTask } from '../pieces/taskState'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitLogOf } from './helpers/gitLogOf'
import { it } from 'vitest'
import { planTaskRows } from '../pieces/taskState'

const tasks = (...numbers: number[]): PlanTask[] => {
  return numbers.map((n) => {
    return { n, title: `Task ${n} title`, steps: [`step of ${n}`] }
  })
}

const commit = (task: number | 'none' | undefined, files: string[], merge = false): TaskCommit => {
  return {
    sha: 'abc',
    subject: 'x',
    at: '2026-12-12T10:00:00.000Z',
    ...(task === undefined ? {} : { task }),
    files,
    merge,
  }
}

describe(commitsOf.name, () => {
  it('should read the task line as a whole line of the body, the files and merges', () => {
    const commits = commitsOf(
      gitLogOf([
        { subject: 'merge side', files: [], parents: 2 },
        { subject: 'in a sentence', body: 'see Task: 3 for why', files: ['g.ts'] },
        { subject: 'with credit', body: 'Task: 3\n\nCo-Authored-By: A <a@b.c>', files: ['f.ts'] },
        { subject: 'mention', body: 'This was Task: 3 in a sentence, not a trailer.', files: ['e ü.ts'] },
        { subject: 'no line', files: ['d.ts'] },
        { subject: 'none one', body: 'Task: none', files: ['c.ts'] },
        { subject: 'x', body: 'Task: 3', files: ['a.ts', 'b.ts'] },
      ])
    )
    const bySubject = (subject: string) => {
      return commits.find((one) => {
        return one.subject === subject
      })
    }
    expect(commits).toHaveLength(7)
    expect(bySubject('x')?.task).toBe(3)
    expect(bySubject('x')?.files).toEqual(['a.ts', 'b.ts'])
    expect(bySubject('none one')?.task).toBe('none')
    expect(bySubject('no line')?.task).toBeUndefined()
    expect(bySubject('mention')?.task).toBeUndefined()
    expect(bySubject('mention')?.files).toEqual(['e ü.ts'])
    expect(bySubject('with credit')?.task).toBe(3)
    expect(bySubject('in a sentence')?.task).toBeUndefined()
    expect(bySubject('merge side')?.merge).toBe(true)
    expect(bySubject('x')?.merge).toBe(false)
  })

  it('should read the piece of work a whole line names, and the time as the events write theirs', () => {
    const [named, unnamed, odd] = commitsOf(
      gitLogOf([
        { subject: 'named', body: 'Work: w-7-laws\nTask: 2\n\nCo-Authored-By: A <a@b.c>', files: ['a.ts'] },
        { subject: 'unnamed', body: 'This is for Work: w-7-laws, said in a sentence.', files: ['b.ts'] },
        { subject: 'odd', files: [], at: 'no time' },
      ])
    )
    expect(named?.work).toBe('w-7-laws')
    expect(named?.task).toBe(2)
    expect(named?.at).toBe('2026-12-12T10:00:00.000Z')
    expect(unnamed?.work).toBeUndefined()
    expect(odd?.at).toBe('')
  })

  it('should read an empty output as no commits', () => {
    expect(commitsOf('')).toEqual([])
  })
})

describe(planTaskRows.name, () => {
  it('should mark done, now and to do', () => {
    const rows = planTaskRows(
      tasks(1, 2, 3, 4),
      [2, 3, 4],
      [commit(2, ['a.ts']), commit(2, ['a.ts', 'b.ts'])],
      true
    )
    expect(
      rows.map((row) => {
        return [row.n, row.state]
      })
    ).toEqual([
      [2, 'done'],
      [3, 'now'],
      [4, 'todo'],
    ])
    expect(rows[0]).toEqual({
      n: 2,
      title: 'Task 2 title',
      state: 'done',
      files: ['a.ts', 'b.ts'],
      steps: ['step of 2'],
    })
  })

  it('should have no task in progress when no agent is at work, and take every task when none are named', () => {
    const rows = planTaskRows(tasks(1, 2, 3), undefined, [commit(1, ['a.ts'])], false)
    expect(
      rows.map((row) => {
        return row.state
      })
    ).toEqual(['done', 'todo', 'todo'])
    expect(planTaskRows(tasks(1, 2), [], [], true)).toHaveLength(2)
  })

  it('should not take a commit of another task, of none, or with no line for a task done', () => {
    const rows = planTaskRows(
      tasks(1, 2),
      undefined,
      [commit('none', ['a.ts']), commit(undefined, ['b.ts']), commit(7, [])],
      true
    )
    expect(
      rows.map((row) => {
        return row.state
      })
    ).toEqual(['now', 'todo'])
  })
})

describe(commitsWithNoTask.name, () => {
  it('should name only the commits that should have had one', () => {
    const named = commit(undefined, ['src/a.ts'])
    const result = commitsWithNoTask([
      named,
      commit('none', ['src/b.ts']),
      commit(3, ['src/c.ts']),
      commit(undefined, ['src/d.ts'], true),
    ])
    expect(result).toEqual([named])
  })
})
