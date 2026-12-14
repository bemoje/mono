import { WRITTEN_AT } from './helpers/fixtures'
import { pieceCommit } from './helpers/fixtures'
import { commitsOfLog } from '../pieces/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import { storedEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { withPlacedTasks } from '../pieces/commits'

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

describe(withPlacedTasks.name, () => {
  it('gives a commit with no Task line the task of its newest commit-placed, and leaves a Task line as it is', () => {
    const placed = (commit: string, task?: number) => {
      return storedEvent('e', WRITTEN_AT, { type: 'commit-placed', commit, task })
    }
    const events = [placed('abc', 1), placed('abc'), placed('def', 2)]
    const placedTasks = withPlacedTasks(
      [pieceCommit('abc123'), pieceCommit('def456', 5), pieceCommit('zzz')],
      events
    )
    expect(valuesOf(placedTasks, 'task')).toEqual(['none', 5, undefined])
    expect(placedTasks[0]?.placed).toBe(true)
  })
})

describe('the Task line of a step', () => {
  it('should read Task: review and Task: tests, in any case, as the steps they name', () => {
    const log = gitSaying([
      { subject: 'a', body: 'Work: w-1-x\nTask: review' },
      { subject: 'b', body: 'Work: w-1-x\nTASK: Tests' },
      { subject: 'c', body: 'Work: w-1-x\nTask: reviewed' },
      { subject: 'd', body: 'Work: w-1-x\nTask: 2\nTask: tests' },
    ])(['log'], '')
    expect(valuesOf(commitsOfLog(log), 'task')).toEqual(['review', 'tests', undefined, 'tests'])
  })
})
