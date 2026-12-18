import { WRITTEN_AT } from './helpers/fixtures'
import { workCommit } from './helpers/fixtures'
import { commitsOfLog } from '../works/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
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

describe('the old Task line of a later subtask', () => {
  it('should read an old Task: review and Task: tests, in any case, as the old step its work numbers', () => {
    const log = gitSaying([
      { subject: 'a', body: 'Work: w-1-x\nTask: review' },
      { subject: 'b', body: 'Work: w-1-x\nTASK: Tests' },
      { subject: 'c', body: 'Work: w-1-x\nTask: reviewed' },
      { subject: 'd', body: 'Work: w-1-x\nTask: 2\nTask: tests' },
    ])(['log'], '')
    expect(valuesOf(commitsOfLog(log), 'oldStep')).toEqual(['review', 'tests', undefined, 'tests'])
  })
})

describe('the commits of a task, and the gate passes of a commit', () => {
  it.skip("should read Task: <handle> as a task's commit and Subtask: N as a subtask's")
  it.skip('should tie a gate pass to the commit it ran before or on')
  it.skip('should tie a gate pass on the parent to a commit made in the same second after it')
})
