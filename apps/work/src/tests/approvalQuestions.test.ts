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
const FOUR_SUBTASKS = [
  '### Task 1: A (opus)',
  ...[2, 3, 4].map((n) => {
    return `### Task ${n}: B${n} (sonnet, split: scope)`
  }),
].join('\n')
const OWNER_REVIEW = '- Owner review: yes\n### Task 1: A (opus)'

const planFileOf = (work: string) => {
  return `.work/2026-12-12-${work}/1-plan.md`
}

/** An open work with its plan; with `answer`, a question of `approval` that the owner settled at `at`. */
function openWork(
  work: string,
  plan: string,
  answer?: { approval: 'plan' | 'review'; at: string; text?: string }
) {
  writeEvents(repo.path, '2026-12-12T07:00:00Z', newEvent('work-opened', { work, title: 'site' }))
  writeFileIn(repo.path, planFileOf(work), plan)
  if (answer) {
    const [asked] = writeEvents(
      repo.path,
      '2026-12-12T08:00:00Z',
      newEvent('awaiting-owner', { work, approval: answer.approval, question: '?', options: ['yes', 'changes'] })
    )
    writeEvents(
      repo.path,
      answer.at,
      newEvent('settled', { event: asked!.id, how: 'answered', answer: answer.text ?? 'changes: rename it' })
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

const askedFor = (work: string, approval: string) => {
  return approvalsAsked().filter((event) => {
    return event.type === 'awaiting-owner' && event.work === work && event.approval === approval
  })
}

describe(askDueApprovals.name, () => {
  it('should ask the owner review, and the plan approval of more than three subtasks, once each when the stage reaches it', () => {
    openWork('w-1-plan', FOUR_SUBTASKS)
    openWork('w-2-review', OWNER_REVIEW)
    openWork('w-3-small', '### Task 1: A (opus)')
    const commits = [doneCommit('w-2-review')]

    expect(askDueApprovals(repo.path, factsOf(commits))).toBe(2)
    expect(askedFor('w-1-plan', 'plan')).toHaveLength(1)
    expect(askedFor('w-1-plan', 'plan')[0]).toMatchObject({ question: expect.stringContaining('4 subtasks') })
    expect(askedFor('w-2-review', 'review')).toHaveLength(1)
    expect(approvalsAsked()).toHaveLength(2)

    expect(askDueApprovals(repo.path, factsOf(commits))).toBe(0)
    expect(approvalsAsked()).toHaveLength(2)
  })

  it('should ask again after an answer of changes only once it changed: the review by a later commit, the plan by its paper, none when the paper is gone', () => {
    openWork('w-1-later', OWNER_REVIEW, { approval: 'review', at: '2026-12-12T09:00:00Z' })
    openWork('w-2-older', OWNER_REVIEW, { approval: 'review', at: '2026-12-12T11:00:00Z' })
    openWork('w-3-edited', FOUR_SUBTASKS, { approval: 'plan', at: '2026-12-12T09:00:00Z' })
    openWork('w-4-same', FOUR_SUBTASKS, { approval: 'plan', at: '2026-12-12T09:00:00Z' })
    openWork('w-5-gone', FOUR_SUBTASKS, { approval: 'plan', at: '2026-12-12T09:00:00Z' })
    // gitSaying gives every commit the time 2026-12-12T10:00:00Z; a paper not edited is older than the answer
    const old = new Date('2026-12-01T00:00:00Z')
    fs.utimesSync(path.join(repo.path, planFileOf('w-4-same')), old, old)
    const commits = [doneCommit('w-1-later'), doneCommit('w-2-older')]
    const facts = factsOf(commits)
    fs.rmSync(path.join(repo.path, planFileOf('w-5-gone')))
    const before = approvalsAsked().length

    expect(askDueApprovals(repo.path, facts)).toBe(2)
    expect(approvalsAsked()).toHaveLength(before + 2)
    expect(askedFor('w-1-later', 'review')).toHaveLength(1)
    expect(askedFor('w-3-edited', 'plan')).toHaveLength(1)
    for (const work of ['w-2-older', 'w-4-same', 'w-5-gone']) {
      expect(
        approvalsAsked().filter((event) => {
          return event.work === work
        }),
        work
      ).toHaveLength(0)
    }
  })

  it('should ask once when another writer asked the same approval at the same moment', () => {
    openWork('w-1-plan', FOUR_SUBTASKS)
    const facts = factsOf()
    writeEvents(
      repo.path,
      '2026-12-13T11:00:00Z',
      newEvent('awaiting-owner', {
        work: 'w-1-plan',
        approval: 'plan',
        question: 'asked meanwhile',
        options: ['yes'],
      })
    )
    expect(askDueApprovals(repo.path, facts)).toBe(0)
    expect(askedFor('w-1-plan', 'plan')).toHaveLength(0)
    expect(
      readEvents(repo.path).filter((event) => {
        return event.type === 'awaiting-owner'
      })
    ).toHaveLength(1)
  })
})

describe(refreshStatus.name, () => {
  it('should write the status with the question it just asked', () => {
    openWork('w-1-plan', FOUR_SUBTASKS)
    refreshStatus(repo.path, gitSaying())
    const [question] = askedFor('w-1-plan', 'plan')
    expect(question).toMatchObject({ q: expect.any(Number) })
    const status = fs.readFileSync(path.join(repo.path, '.work/status.md'), 'utf8')
    expect(status).toContain(
      `Q${question?.type === 'awaiting-owner' ? question.q : ''}: May w-1-plan (site) go on with the 4 subtasks of its plan?`
    )
    expect(askedFor('w-1-plan', 'plan')).toHaveLength(1)
  })
})
