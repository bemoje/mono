import type { NewEvent } from '../../src/events/writtenEvent'
import type { StatusEntry } from '../../src/status/statusGroups'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatherStatus } from '../../src/status/gatherStatus'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { statusEntries } from '../../src/status/statusGroups'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()
const OPENED_AT = '2026-12-12T10:00:00Z'
const LATER = '2026-12-12T11:00:00Z'

const nameOf = (entry: StatusEntry): string => {
  switch (entry.kind) {
    case 'work': {
      return entry.status.work.handle
    }
    case 'task': {
      return entry.status.task.handle
    }
    case 'queued': {
      return entry.item.handle
    }
    case 'spec': {
      return entry.spec.path
    }
  }
}
const workOpened = (work: string) => {
  return newEvent('work-opened', { work, title: work })
}
const taskOpened = (task: string) => {
  return newEvent('task-opened', { task, title: task })
}
const held = (owner: object) => {
  return newEvent('held', { ...owner, until: 'the release', starts: 'on-word' })
}
const asked = (owner: object) => {
  return newEvent('awaiting-owner', { ...owner, question: 'Q?', options: ['a'], pick: 'a' })
}
const queued = newEvent('queued', { queued: 'b-1-x', title: 'x', start: '/work x' })
const OWNER_REVIEW_SPEC = [
  '### Subtask 1: A (build, opus)',
  '### Subtask 2: B (review, opus)',
  '### Subtask 3: C (owner-review)',
  '### Subtask 4: D (gate: yarn prepush)',
].join('\n')

describe(statusEntries.name, () => {
  const entriesOf = (events: readonly NewEvent[], commitLines: readonly string[] = []) => {
    writeEvents(repo.path, OPENED_AT, ...events)
    const run = gitSaying(
      commitLines.map((body) => {
        return { subject: 's', body }
      })
    )
    return statusEntries(gatherStatus(repo.path, { run, laws: [], now: Date.parse(LATER) }))
  }

  const [WORK, TASK] = ['w-1-x', 't-1-x']
  it.each<[string, string, readonly NewEvent[], readonly string[]]>([
    ['an open work', 'in-progress', [workOpened(WORK)], []],
    ['an open task', 'in-progress', [taskOpened(TASK)], []],
    ['a blocked task', 'in-progress', [taskOpened(TASK), newEvent('blocked', { task: TASK, on: 'ci' })], []],
    [
      'a work with a matter of it put off, as before there were holds',
      'in-progress',
      [workOpened(WORK), newEvent('deferred', { work: WORK, what: 'the docs', until: 'later' })],
      [],
    ],
    ['a held work with no commit', 'backlog', [workOpened(WORK), held({ work: WORK })], []],
    ['a held work with a commit', 'paused', [workOpened(WORK), held({ work: WORK })], [`Work: ${WORK}`]],
    ['a held task with no commit', 'backlog', [taskOpened(TASK), held({ task: TASK })], []],
    ['a held task with a commit', 'paused', [taskOpened(TASK), held({ task: TASK })], [`Task: ${TASK}`]],
    [
      'a work started again',
      'in-progress',
      [workOpened(WORK), held({ work: WORK }), newEvent('started', { work: WORK })],
      [],
    ],
    ['a task with an open question', 'waiting', [taskOpened(TASK), asked({ task: TASK })], []],
    [
      'a held work with an open question',
      'backlog',
      [workOpened(WORK), asked({ work: WORK }), held({ work: WORK })],
      [],
    ],
    [
      'a closed task that was held',
      'done',
      [taskOpened(TASK), held({ task: TASK }), newEvent('task-closed', { task: TASK, outcome: 'given-up' })],
      [],
    ],
    ['a queued item', 'backlog', [queued], []],
    [
      'a queued item started, and tied to nothing yet',
      'in-progress',
      [queued, newEvent('started', { queued: 'b-1-x' })],
      [],
    ],
  ])('should put %s in %s', (_what, group, events, commitLines) => {
    const entries = entriesOf(events, commitLines)
    expect(entries).toHaveLength(1)
    expect(entries[0]?.group).toBe(group)
  })

  it('should put a work at its owner review in waiting, and one whose review asked for changes in in-progress', () => {
    writeFileIn(repo.path, `.work/2026-12-12-${WORK}/spec.md`, OWNER_REVIEW_SPEC)
    const commits = [`Work: ${WORK}\nSubtask: 2`, `Work: ${WORK}\nSubtask: 1`]
    expect(entriesOf([workOpened(WORK)], commits)[0]?.group).toBe('waiting')
    const [review] = writeEvents(repo.path, LATER, {
      ...asked({ work: WORK, approval: 'review' }),
    })
    const changes = newEvent('settled', { event: review?.id, how: 'answered', answer: 'changes' })
    expect(entriesOf([changes], commits)[0]?.group).toBe('in-progress')
  })

  it('should put a spec that no work was opened from in the backlog, which is the oldest first', () => {
    writeFileIn(repo.path, '.work/specs/new.md', '# New\n')
    const entries = entriesOf([workOpened(WORK), held({ work: WORK }), queued])
    writeEvents(repo.path, '2026-12-01T10:00:00Z', newEvent('queued', { queued: 'b-2-y', title: 'y', start: 'y' }))
    const names = entriesOf([]).map(nameOf)
    expect(entries.map(nameOf)).toContain('.work/specs/new.md')
    expect(names.indexOf('b-2-y')).toBeLessThan(names.indexOf(WORK))
  })
})
