import { WRITTEN_AT } from './helpers/fixtures'
import { workCommit } from './helpers/fixtures'
import { commitsOfLog } from '../works/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { gatePassesOf } from '../works/gatePasses'
import { gitSaying } from './helpers/fixtures'
import { storedEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { withPlacedSubtasks } from '../works/commits'

describe(commitsOfLog.name, () => {
  it('reads the Work and Subtask lines as whole lines of the body, and the files and merges', () => {
    const log = gitSaying([
      { subject: 'a', body: 'text\nWork: w-1-x\nSubtask: 3\nCo-Authored-By: me', files: ['a.ts', 'b.ts'] },
      { subject: 'b', body: 'about Subtask: 4 in a sentence\nSubtask: none\nWork: w-2-y', parents: 2 },
      { subject: 'c' },
    ])(['log'], '')
    const [one, two, three] = commitsOfLog(log)
    expect(one).toMatchObject({ work: 'w-1-x', subtask: 3, files: ['a.ts', 'b.ts'], merge: false })
    expect(two).toMatchObject({ work: 'w-2-y', subtask: 'none', merge: true })
    expect([three?.subject, three?.work, three?.subtask]).toEqual(['c', undefined, undefined])
    expect(commitsOfLog('')).toEqual([])
  })
})

describe(withPlacedSubtasks.name, () => {
  it('gives a commit with no Subtask line the subtask of its newest commit-placed, and leaves a Subtask line as it is', () => {
    const placed = (commit: string, subtask?: number) => {
      return storedEvent('e', WRITTEN_AT, { type: 'commit-placed', commit, subtask })
    }
    const events = [placed('abc', 1), placed('abc'), placed('def', 2)]
    const placedSubtasks = withPlacedSubtasks(
      [workCommit('abc123'), workCommit('def456', 5), workCommit('zzz')],
      events
    )
    expect(valuesOf(placedSubtasks, 'subtask')).toEqual(['none', 5, undefined])
    expect(placedSubtasks[0]?.placed).toBe(true)
  })
})

describe('the commits of a task, and the gate passes of a commit', () => {
  const PARENT = 'p'.repeat(40)
  const [commit] = commitsOfLog(gitSaying([{ subject: 'a', body: 'Work: w-1-x' }])(['log'], ''))
  const passAt = (at: string, head: string) => {
    return storedEvent('e', at, { type: 'gate-passed', gate: 'precommit', head })
  }
  const heads = (...passes: ReturnType<typeof passAt>[]) => {
    return valuesOf(gatePassesOf([commit!], passes), 'head')
  }

  it("should read Task: <handle> as a task's commit and Subtask: N as a subtask's", () => {
    const log = gitSaying([
      { subject: 'a', body: 'Task: t-3-fix' },
      { subject: 'b', body: 'Work: w-1-x\nSubtask: 2' },
    ])(['log'], '')
    const [task, subtask] = commitsOfLog(log)
    expect(task).toMatchObject({ task: 't-3-fix' })
    expect(task?.work).toBeUndefined()
    expect(subtask).toMatchObject({ work: 'w-1-x', subtask: 2 })
  })

  it('should tie a gate pass to the commit it ran before or on', () => {
    expect(heads(passAt('2026-12-12T09:00:00Z', PARENT), passAt('2026-12-12T09:30:00Z', commit!.sha))).toEqual([
      PARENT,
      commit!.sha,
    ])
    expect(heads(passAt('2026-12-12T09:00:00Z', 'f'.repeat(40)))).toEqual([])
  })

  it('should tie a gate pass on the parent to a commit made in the same second after it', () => {
    expect(heads(passAt('2026-12-12T10:00:00.500Z', PARENT))).toEqual([PARENT])
    expect(heads(passAt('2026-12-12T10:00:01.000Z', PARENT))).toEqual([])
  })
})
