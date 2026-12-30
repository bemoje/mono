import type { Commit } from '../../src/works/commits'
import type { WorkStage } from '../../src/works/workStage'
import type { StageEvidence } from '../../src/works/workStage'
import type { WrittenEvent } from '../../src/events/writtenEvent'
import { approvalOf } from '../../src/works/ownerApprovals'
import { branchTipCommit } from '../../src/works/commits'
import { commitsOfLog } from '../../src/works/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { workCommit } from '../helpers/fixtures'
import { withAddedSubtask } from '../../src/works/specText'
import { workStage } from '../../src/works/workStage'
import { readDefinition } from '../../src/works/workDefinition'
import { storedEvent } from '../helpers/fixtures'

const WORK = 'w-1-a-work'
const EARLY = '2026-12-01T10:00:00.000Z'
const LATE = '2026-12-01T12:00:00.000Z'

/** A spec of `builds` builds, a review, an owner review when asked, the tests unless left out, and a prepush. */
function specOf(builds: number, how: { owner?: boolean; noTests?: boolean } = {}): string {
  const lines = [
    ...Array.from({ length: builds }, () => {
      return 'build, opus'
    }),
    'review, opus',
    ...(how.owner ? ['owner-review'] : []),
    ...(how.noTests ? [] : ['tests, sonnet']),
    'gate: yarn prepush',
  ]
  return lines
    .map((kind, i) => {
      return `### Subtask ${i + 1}: S${i + 1} (${kind})`
    })
    .join('\n')
}

function evidenceOf(spec: string, rest: Partial<StageEvidence> = {}): StageEvidence {
  return {
    handle: WORK,
    isClosed: false,
    reading: readDefinition(spec),
    hasPlan: false,
    commits: [],
    events: [],
    ...rest,
  }
}

function commitOf(subtask: Commit['subtask'], at = EARLY): Commit {
  return { ...workCommit(`c${String(subtask)}`, subtask), at }
}

let eventCount = 0
function eventOf(type: string, at: string, body: object = {}): WrittenEvent {
  eventCount += 1
  return storedEvent(`${eventCount}-aaaaaaaa`, at, { type, ...body })
}

const asked = (id: string, q?: number, work = WORK) => {
  return storedEvent(id, EARLY, {
    type: 'awaiting-owner',
    work,
    approval: 'review',
    question: '?',
    options: [],
    q,
  })
}
const settled = (event: string, answer: string, at = LATE, how = 'answered') => {
  return eventOf('settled', at, { event, how, answer })
}

describe(workStage.name, () => {
  it('should be closed for a closed work, else no-definition with the problems of its spec, or that it has none', () => {
    expect(workStage(evidenceOf(specOf(1), { isClosed: true })).kind).toBe('closed')
    expect(workStage(evidenceOf('', { reading: undefined }))).toEqual({
      kind: 'no-definition',
      problems: ['it has no spec.md: yarn work open puts its spec there'],
    })
    expect(workStage(evidenceOf('### Subtask 1: A (build)'))).toMatchObject({ kind: 'no-definition' })
  })

  it('should be on hold for a held work, whatever it owes, until it is started or closed', () => {
    const hold = eventOf('held', EARLY, { work: WORK, until: 'the release', starts: 'on-word' })
    const ofOtherWork = eventOf('held', EARLY, { work: 'w-2-other', until: 'x', starts: 'on-word' })
    const started = eventOf('started', LATE, { work: WORK })
    expect(workStage(evidenceOf(specOf(1), { events: [hold] }))).toEqual({ kind: 'on-hold', until: 'the release' })
    expect(workStage(evidenceOf(specOf(1), { events: [ofOtherWork] })).kind).toBe('subtask')
    expect(workStage(evidenceOf(specOf(1), { events: [hold, started] })).kind).toBe('subtask')
    expect(workStage(evidenceOf(specOf(1), { events: [hold], isClosed: true })).kind).toBe('closed')
  })

  it('should go through the subtasks in order, each done by its Subtask: N commit or a subtask-done of its work', () => {
    const spec = specOf(1)
    const stageOf = (rest: Partial<StageEvidence>): WorkStage => {
      return workStage(evidenceOf(spec, rest))
    }
    expect(stageOf({})).toMatchObject({ kind: 'subtask', subtask: { n: 1 } })
    expect(stageOf({ commits: [commitOf(1)] })).toMatchObject({ kind: 'subtask', subtask: { n: 2 } })
    const reviewDone = eventOf('subtask-done', EARLY, { work: WORK, subtask: 2, why: 'no change' })
    expect(stageOf({ commits: [commitOf(1)], events: [reviewDone] })).toMatchObject({ subtask: { n: 3 } })
    const ofOtherWork = eventOf('subtask-done', EARLY, { work: 'w-2-other', subtask: 1, why: 'x' })
    expect(stageOf({ events: [ofOtherWork] })).toMatchObject({ subtask: { n: 1 } })
    expect(stageOf({ commits: [commitOf('none')] })).toMatchObject({ subtask: { n: 1 } })
  })

  it('should count no subtask as done by a merge commit that has a Subtask: line', () => {
    const merged = gitSaying([{ subject: 'm', body: `Work: ${WORK}\nSubtask: 1`, parents: 2 }])
    const commits = commitsOfLog(merged(['log'], ''))
    expect(workStage(evidenceOf(specOf(1), { commits }))).toMatchObject({ subtask: { n: 1 } })
  })

  it('should be the owner review after the Claude review,with its open question, until the owner says yes, also after an answer of changes', () => {
    const spec = specOf(1, { owner: true })
    const reviewed = [commitOf(1), commitOf(2)]
    const stageOf = (events: WrittenEvent[]) => {
      return workStage(evidenceOf(spec, { commits: reviewed, events }))
    }
    expect(stageOf([])).toMatchObject({ kind: 'subtask', subtask: { n: 3, kind: 'owner-review' } })
    const first = asked('q-1', 8)
    expect(stageOf([first])).toMatchObject({ subtask: { n: 3 }, q: 8 })
    const changes = settled('q-1', 'Q8 change the names')
    expect(stageOf([first, changes])).not.toHaveProperty('q')
    const again = asked('q-2', 9)
    expect(stageOf([first, changes, again])).toMatchObject({ q: 9 })
    expect(stageOf([first, changes, again, settled('q-2', 'yes')])).toMatchObject({ subtask: { n: 4 } })
  })

  it('should go from the review to the gate for a work with no tests, and from the owner review to it after the owner says yes', () => {
    const noTests = specOf(1, { noTests: true })
    expect(workStage(evidenceOf(noTests, { commits: [commitOf(1)] }))).toMatchObject({
      subtask: { n: 2, kind: 'review' },
    })
    const reviewed = [commitOf(2), commitOf(1)]
    expect(workStage(evidenceOf(noTests, { commits: reviewed }))).toMatchObject({
      subtask: { n: 3, kind: 'gate' },
    })
    const passed = eventOf('gate-passed', LATE, { gate: 'prepush', head: 'c2' })
    expect(workStage(evidenceOf(noTests, { commits: reviewed, events: [passed] })).kind).toBe('ready-to-land')

    const withOwner = specOf(1, { owner: true, noTests: true })
    const approved = [asked('q-1', 8), settled('q-1', 'yes')]
    expect(workStage(evidenceOf(withOwner, { commits: reviewed, events: approved }))).toMatchObject({
      subtask: { n: 4, kind: 'gate' },
    })
  })

  it('should be at the plan only for a work of more than one build', () => {
    expect(workStage(evidenceOf(specOf(2))).kind).toBe('plan')
    expect(workStage(evidenceOf(specOf(2), { hasPlan: true }))).toMatchObject({
      kind: 'subtask',
      subtask: { n: 1 },
    })
    expect(workStage(evidenceOf(specOf(1))).kind).toBe('subtask')
  })

  it('should be at a subtask added later once the ones before it are done, with no plan owed for a second build', () => {
    const added = withAddedSubtask(specOf(1), 'More (build, opus)').spec
    const stageOf = (commits: Commit[], ...events: WrittenEvent[]) => {
      return workStage(evidenceOf(added, { commits, events }))
    }
    const passed = eventOf('gate-passed', LATE, { gate: 'prepush', head: 'c3' })
    const before = [commitOf(3), commitOf(2), commitOf(1)]

    expect(stageOf([commitOf(1)])).toMatchObject({ kind: 'subtask', subtask: { n: 2 } })
    expect(stageOf(before, passed)).toMatchObject({ kind: 'subtask', subtask: { n: 5, title: 'More' } })
    expect(stageOf([commitOf(5, LATE), ...before], passed).kind).toBe('ready-to-land')
  })

  describe('at its gate', () => {
    const AFTER = '2026-12-01T13:00:00.000Z'
    const passOn = (head: string, at: string) => {
      return eventOf('gate-passed', at, { gate: 'prepush', head })
    }
    const passOnTree = (tree: string) => {
      return eventOf('gate-passed', AFTER, { gate: 'prepush', head: 'elsewhere', tree })
    }
    const stageAtGate = (commits: Commit[], ...events: WrittenEvent[]) => {
      return workStage(evidenceOf(specOf(1), { commits, events })).kind
    }
    const newestFirst = [commitOf(3, LATE), commitOf(2), commitOf(1)]

    it('should keep a gate as done when a subtask after it commits', () => {
      const spec = withAddedSubtask(specOf(1), 'More (build, opus)').spec
      const commits = [commitOf(5, AFTER), ...newestFirst]
      const stageAfter = workStage(evidenceOf(spec, { commits, events: [passOnTree('tree of c3')] }))
      expect(stageAfter.kind).toBe('ready-to-land')
    })

    it('should count a gate as done only by a pass after the subtask before it', () => {
      expect(stageAtGate(newestFirst, passOn('c3', EARLY))).toBe('subtask')
      expect(stageAtGate(newestFirst, passOn('c3', AFTER))).toBe('ready-to-land')
    })

    it('should count a gate as done only by a pass on the tree of the newest commit, saying which that is', () => {
      const stageOf = (tree: string) => {
        return workStage(evidenceOf(specOf(1), { commits: newestFirst, events: [passOnTree(tree)] }))
      }
      expect(stageOf('tree of c2')).toMatchObject({ subtask: { kind: 'gate' }, newest: 'c3' })
      expect(stageOf('tree of c3').kind).toBe('ready-to-land')
    })

    it('should go by the tip of the branch, there or merged, whatever other commit of the work is newer or gated', () => {
      const unnamed = { sha: 'u4', tree: 'tree of u4' }
      const tip = branchTipCommit(unnamed, newestFirst)
      const kindWith = (tips: Pick<StageEvidence, 'tip' | 'mergedTip'>, pass: WrittenEvent) => {
        return workStage(evidenceOf(specOf(1), { commits: newestFirst, events: [pass], ...tips })).kind
      }
      for (const tips of [{ tip }, { mergedTip: tip }]) {
        expect(kindWith(tips, passOnTree('tree of c3'))).toBe('subtask')
        expect(kindWith(tips, passOnTree('tree of u4'))).toBe('ready-to-land')
      }
      const older = branchTipCommit({ sha: 'c2', tree: 'tree of c2' }, newestFirst)
      expect(kindWith({ tip: older }, passOnTree('tree of c2'))).toBe('ready-to-land')
    })

    it('should count a pass with no tree on the tip of the branch, and once that is gone on the newest named commit', () => {
      const tip = branchTipCommit({ sha: 'u4', tree: 'tree of u4' }, newestFirst)
      const kindWith = (tips: Pick<StageEvidence, 'tip' | 'mergedTip'>, head: string) => {
        const events = [passOn(head, AFTER)]
        return workStage(evidenceOf(specOf(1), { commits: newestFirst, events, ...tips })).kind
      }
      expect(kindWith({ tip }, 'c3')).toBe('subtask')
      expect(kindWith({ tip }, 'u4')).toBe('ready-to-land')
      expect(kindWith({ mergedTip: tip }, 'c3')).toBe('ready-to-land')
    })
  })
})

describe(approvalOf.name, () => {
  it('should be unasked, open with its number, approved by an answer that begins with yes in any case, refused by any other or a settling that is no answer', () => {
    expect(approvalOf([], WORK, 'review')).toEqual({ kind: 'unasked' })
    expect(approvalOf([asked('q-1', 3)], WORK, 'review')).toEqual({ kind: 'open', q: 3 })
    expect(approvalOf([asked('q-1')], WORK, 'review')).toEqual({ kind: 'open' })
    for (const answer of ['yes', 'YES, go', '  Yes.']) {
      expect(approvalOf([asked('q-1'), settled('q-1', answer)], WORK, 'review').kind, answer).toBe('approved')
    }
    for (const answer of ['no', 'yesterday', 'not yes', 'Q3 yes', '']) {
      expect(approvalOf([asked('q-1'), settled('q-1', answer)], WORK, 'review').kind, answer).toBe('refused')
    }
    expect(approvalOf([asked('q-1'), settled('q-1', 'yes', LATE, 'dropped')], WORK, 'review')).toEqual({
      kind: 'refused',
      at: LATE,
    })
  })

  it('should go by the newest question of that work only', () => {
    const events = [asked('q-1', 1), settled('q-1', 'yes'), asked('q-2', 2), asked('q-4', 4, 'w-2-other')]
    expect(approvalOf(events, WORK, 'review')).toEqual({ kind: 'open', q: 2 })
    expect(approvalOf([...events, settled('q-4', 'yes')], 'w-2-other', 'review').kind).toBe('approved')
    expect(approvalOf(events, 'w-9-none', 'review')).toEqual({ kind: 'unasked' })
  })
})
