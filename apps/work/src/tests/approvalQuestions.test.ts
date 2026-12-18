import type { LoggedCommit } from './helpers/fixtures'
import type { WrittenEvent } from '../events/writtenEvent'
import { askDueApprovals } from '../status/approvalQuestions'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gatherStatus } from '../status/gatherStatus'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { refreshStatus } from '../status/statusFile'
import { useTempRepo } from './helpers/tempRepo'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
/** An old plan of one build and an owner review: its owner review is subtask 2. */
const OWNER_REVIEW = '- Owner review: yes\n### Task 1: A (opus)'

const planFileOf = (work: string) => {
  return `.work/2026-12-12-${work}/1-plan.md`
}

/** An open work with its plan; with `answeredAt`, a question of its owner review that the owner settled then. */
function openWork(work: string, plan: string, answeredAt?: string) {
  writeEvents(repo.path, '2026-12-12T07:00:00Z', newEvent('work-opened', { work, title: 'site' }))
  writeFileIn(repo.path, planFileOf(work), plan)
  if (answeredAt) {
    const [asked] = writeEvents(
      repo.path,
      '2026-12-12T08:00:00Z',
      newEvent('awaiting-owner', { work, approval: 'review', question: '?', options: ['yes', 'changes'] })
    )
    writeEvents(
      repo.path,
      answeredAt,
      newEvent('settled', { event: asked!.id, how: 'answered', answer: 'changes' })
    )
  }
}

const doneCommit = (work: string): LoggedCommit => {
  return { subject: `of ${work}`, body: `Work: ${work}\nTask: 1` }
}

const factsOf = (commits: LoggedCommit[] = []) => {
  return gatherStatus(repo.path, { run: gitSaying(commits), laws: [], now: NOW_MS })
}

const approvalsAsked = (): WrittenEvent[] => {
  return readEvents(repo.path).filter((event) => {
    return event.type === 'awaiting-owner' && event.by === 'hook'
  })
}

const askedFor = (work: string) => {
  return approvalsAsked().filter((event) => {
    return event.type === 'awaiting-owner' && event.work === work && event.approval === 'review'
  })
}

describe(askDueApprovals.name, () => {
  it('should ask the owner review once when the stage reaches it, and not before', () => {
    openWork('w-1-review', OWNER_REVIEW)
    openWork('w-2-early', OWNER_REVIEW)
    const commits = [doneCommit('w-1-review')]

    expect(askDueApprovals(repo.path, factsOf(commits))).toBe(1)
    expect(askedFor('w-1-review')[0]).toMatchObject({ holdsUp: 'subtask 3 of w-1-review' })
    expect(askDueApprovals(repo.path, factsOf(commits))).toBe(0)
    expect(approvalsAsked()).toHaveLength(1)
  })

  it('should ask again after an answer of changes only once a commit came after it', () => {
    openWork('w-1-later', OWNER_REVIEW, '2026-12-12T09:00:00Z')
    openWork('w-2-older', OWNER_REVIEW, '2026-12-12T11:00:00Z')
    // gitSaying gives every commit the time 2026-12-12T10:00:00Z
    const facts = factsOf([doneCommit('w-1-later'), doneCommit('w-2-older')])
    expect(askDueApprovals(repo.path, facts)).toBe(1)
    expect(askedFor('w-1-later')).toHaveLength(1)
    expect(askedFor('w-2-older')).toHaveLength(0)
  })

  it('should ask once when another writer asked the same approval at the same moment', () => {
    openWork('w-1-review', OWNER_REVIEW)
    const facts = factsOf([doneCommit('w-1-review')])
    const meanwhile = { work: 'w-1-review', approval: 'review', question: 'asked meanwhile', options: ['yes'] }
    writeEvents(repo.path, '2026-12-13T11:00:00Z', newEvent('awaiting-owner', meanwhile))
    expect(askDueApprovals(repo.path, facts)).toBe(0)
    expect(askedFor('w-1-review')).toHaveLength(0)
  })
})

describe(refreshStatus.name, () => {
  it('should write the status with the question it just asked', () => {
    openWork('w-1-review', OWNER_REVIEW)
    refreshStatus(repo.path, gitSaying([doneCommit('w-1-review')]))
    const [question] = askedFor('w-1-review')
    expect(question).toMatchObject({ q: expect.any(Number) })
    const status = fs.readFileSync(path.join(repo.path, '.work/status.md'), 'utf8')
    expect(status).toContain(
      `Q${question?.type === 'awaiting-owner' ? question.q : ''}: Is the work of w-1-review (site) approved?`
    )
  })
})
