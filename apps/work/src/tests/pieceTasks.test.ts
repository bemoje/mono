import type { PieceCommit } from '../pieces/commits'
import type { PieceTask } from '../pieces/pieceTasks'
import { commitsOfLog } from '../pieces/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { valuesOf } from './helpers/workRepo'
import { storedEvent } from './helpers/workRepo'
import { pieceTasks } from '../pieces/pieceTasks'
import { planTasks } from '../pieces/planTasks'
import { recordedOrder } from '../pieces/orderLines'
import { withPlacedTasks } from '../pieces/commits'

const commit = (sha: string, task?: PieceCommit['task'], files: string[] = []): PieceCommit => {
  return {
    sha,
    subject: 's',
    at: '2026-12-12T10:00:00Z',
    ...(task === undefined ? {} : { task }),
    files,
    merge: false,
  }
}
const WRITTEN_AT = '2026-12-12T10:00:00Z'

describe(commitsOfLog.name, () => {
  it('reads the Work and Task lines as whole lines of the body, and the files and merges', () => {
    const log = gitSaying([
      { subject: 'a', body: 'text\nWork: w-1-x\nTask: 3\nCo-Authored-By: me', files: ['a.ts', 'b.ts'] },
      { subject: 'b', body: 'about Task: 4 in a sentence\nTask: none\nWork: w-2-y', parents: 2 },
      { subject: 'c' },
    ])(['log'], '')
    const [one, two, three] = commitsOfLog(log)
    expect(one).toMatchObject({ work: 'w-1-x', task: 3, files: ['a.ts', 'b.ts'], merge: false })
    expect(two).toMatchObject({ work: 'w-2-y', task: 'none', merge: true })
    expect([three?.subject, three?.work, three?.task]).toEqual(['c', undefined, undefined])
    expect(commitsOfLog('')).toEqual([])
  })
})

describe(pieceTasks.name, () => {
  const tasks = [1, 2, 3].map((n) => {
    return { n, title: `t${n}`, steps: [] }
  })

  it('marks done by a commit or a task-done, now for the first not done while an agent works, else to do', () => {
    const commits = [commit('a', 1, ['x.ts']), commit('b', 1, ['x.ts', 'y.ts']), commit('c', 'none')]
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
    const work = { commits: [commit('a', 1), commit('b', 2)], events: [] }
    const states = (roles: string[]) => {
      return valuesOf(pieceTasks({ tasks, own: undefined }, { ...work, rolesAtWork: roles }), 'state')
    }
    expect(states(['task-1'])).toEqual(['now', 'done', 'todo'])
    expect(states(['tasks-2-3'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-2', 'reviewer'])).toEqual(['done', 'now', 'now'])
    expect(states(['task-9', 'tasks-3-1', 'task-x'])).toEqual(['done', 'done', 'now'])
  })
})

describe(withPlacedTasks.name, () => {
  it('gives a commit with no Task line the task of its newest commit-placed, and leaves a Task line as it is', () => {
    const placed = (commit: string, task?: number) => {
      return storedEvent('e', WRITTEN_AT, { type: 'commit-placed', commit, task })
    }
    const events = [placed('abc', 1), placed('abc'), placed('def', 2)]
    const placedTasks = withPlacedTasks([commit('abc123'), commit('def456', 5), commit('zzz')], events)
    expect(valuesOf(placedTasks, 'task')).toEqual(['none', 5, undefined])
    expect(placedTasks[0]?.placed).toBe(true)
  })
})

describe(planTasks.name, () => {
  it('reads tasks and their steps, with Windows line endings, and nothing inside a fenced code block', () => {
    const text =
      '### Task 1: First\r\n- [ ] **Step 1: One** more\r\n- [x] **Step 2: Two**\r\n### Task 2: Second  \r\n'
    expect(planTasks(text)).toEqual([
      { n: 1, title: 'First', steps: ['One', 'Two'] },
      { n: 2, title: 'Second', steps: [] },
    ])
    expect(planTasks('### Task 1: A\n```md\n### Task 2: no\n```\n~~~~\n### Task 3: no\n~~~\n~~~~\n')).toHaveLength(
      1
    )
  })
})

describe(recordedOrder.name, () => {
  const task = (n: number, title: string, state: PieceTask['state'] = 'todo') => {
    return { n, title, state }
  }
  const site = {
    piece: { handle: 'w-2-site', number: 2 },
    tasks: [task(1, 'Build the page'), task(2, 'Ship'), task(3, 'Test it', 'done'), task(4, 'Doc', 'done')],
  }
  const api = { piece: { handle: 'w-3-api', number: 3 }, tasks: [task(1, 'Other')] }
  const order = (list: string[], work?: string) => {
    return [storedEvent('o', WRITTEN_AT, { type: 'order-set', list, work })]
  }

  it('matches a line to its piece and task, not inside a path or a longer name, and leaves it out of Up next', () => {
    const lines = [
      'w-2 task 1: page',
      'w-3-api task 1: x',
      'task 2 of it',
      'free line',
      'tasks 3 and 4',
      'tasks 1 and 2',
    ]
    // there is one: the order names the pieces
    const { lines: matched, upNext } = recordedOrder(order(lines, 'w-2-site'), [site, api])!
    expect(valuesOf(matched, 'work')).toEqual([
      'w-2-site',
      'w-3-api',
      'w-2-site',
      undefined,
      'w-2-site',
      undefined,
    ])
    expect(valuesOf(matched, 'task')).toEqual([1, 1, 2, undefined, undefined, undefined])
    expect(matched[4]?.tasks).toEqual([3, 4])
    expect(valuesOf(upNext, 'text')).toEqual(['free line', 'tasks 1 and 2'])
    const named = ['.work/2026-12-12-w-2-site/x.md', 'w-2-site-longer name', 'do w-2-site now']
    expect(valuesOf(recordedOrder(order(named), [site])?.lines ?? [], 'work')).toEqual([
      undefined,
      undefined,
      'w-2-site',
    ])
  })
})
