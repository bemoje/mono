import { activityRows } from '../../site/src/utils/activityRows'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { noTasksWords } from '../../site/src/utils/pieceRows'
import { paperRows } from '../../site/src/utils/pieceRows'
import { storyRows } from '../../site/src/utils/pieceRows'
import { stageWords } from '../../site/src/utils/pieceLook'
import { taskRows } from '../../site/src/utils/pieceRows'
import { pieceAgentState } from '../../site/src/utils/pieceLook'
import { pieceAgentsWords } from '../../site/src/utils/pieceLook'
import { rowAsNow } from '../../site/src/utils/activityRows'
import { answerableOf } from '../../site/src/utils/answerable'
import { goneWords } from '../../site/src/utils/settlements'
import { matterDetailOf } from '../../site/src/utils/matterDetails'
import { inboxRows } from '../../site/src/utils/inboxRows'
import { lawRows } from '../../site/src/utils/lawRows'
import { proposalLawLabel } from '../../site/src/utils/lawRows'
import { readEvents } from '../database/eventsTable'
import { siteFacts } from '../server/siteFacts'
import { useTempRepo } from './helpers/tempRepo'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'
import { writeScenario } from './helpers/tempRepo'

const repo = useTempRepo()
const PLAN = '### Task 1: First (opus)\n### Task 2: Second (sonnet, split: scope)\n'
const NOW_MS = Date.parse('2026-12-13T12:30:00Z')
const TWO_HOURS_LATER_MS = NOW_MS + 2 * 60 * 60 * 1000
/** A left-open row is named by the id of its event, which is new each run. */
const withoutId = (line: string) => {
  return line.replace(/:[^:]*-[0-9a-f]{8}:/, ':id:')
}
const factsAt = (now = NOW_MS) => {
  return siteFacts(repo.path, { run: gitSaying(), now })
}

describe(inboxRows.name, () => {
  it('lists the groups as INBOX_GROUPS orders them: Needs you by what holds work up first, Pieces, At work, Left open oldest first', () => {
    writeScenario(repo.path)
    const rows = inboxRows(factsAt(), NOW_MS)
    const described = rows.map((row) => {
      return withoutId(`${row.group}:${row.name}:${row.pill}`)
    })
    expect(described.join()).toBe(
      'needs:Q1:holds up,needs:Q2:you do,needs:Q3:new law?,pieces:w-1:running,work:a1:at work,left:id:put off'
    )
    expect(valuesOf(rows, 'needsYou')).toEqual([true, true, true, false, false, false])
    expect(
      rows.find((row) => {
        return row.group === 'pieces'
      })?.progress
    ).toEqual({ done: 0, all: 2 })
  })

  it('should list every open put-off, blocked and found thing in Left open, oldest first, and count none of them as waiting on the owner', () => {
    writeEvents(repo.path, '2026-12-13T08:00:00Z', newEvent('deferred', { what: 'done already', until: 'x' }))
    const [settledOne] = readEvents(repo.path)
    writeEvents(repo.path, '2026-12-13T08:30:00Z', newEvent('settled', { event: settledOne?.id, how: 'done' }))
    writeEvents(repo.path, '2026-12-13T11:00:00Z', newEvent('deferred', { what: 'later', until: 'x' }))
    writeEvents(repo.path, '2026-12-13T10:00:00Z', newEvent('blocked', { on: 'ci' }))
    writeEvents(repo.path, '2026-12-13T09:00:00Z', newEvent('found', { where: 'a.ts', what: 'a dead branch' }))
    const rows = inboxRows(factsAt(), NOW_MS)
    expect(valuesOf(rows, 'pill')).toEqual(['found', 'blocked', 'put off'])
    expect(valuesOf(rows, 'title')).toEqual(['a.ts: a dead branch', 'Blocked on ci', 'later, until x'])
    expect(valuesOf(rows, 'group')).toEqual(['left', 'left', 'left'])
    expect(valuesOf(rows, 'needsYou')).toEqual([false, false, false])
  })

  it('should list nothing in Left open when nothing is open, and one row for a single thing', () => {
    expect(inboxRows(factsAt(), NOW_MS)).toEqual([])
    writeEvents(repo.path, '2026-12-13T09:00:00Z', newEvent('blocked', { on: 'ci' }))
    expect(valuesOf(inboxRows(factsAt(), NOW_MS), 'pill')).toEqual(['blocked'])
  })

  it('should offer Done and Drop it for a blocked and a found row as for a put-off one, and settle each as done or dropped', () => {
    const [put, blocked, found] = writeEvents(
      repo.path,
      '2026-12-13T09:00:00Z',
      newEvent('deferred', { what: 'later', until: 'x' }),
      newEvent('blocked', { on: 'ci' }),
      newEvent('found', { where: 'a.ts', what: 'a dead branch' })
    )
    const rows = inboxRows(factsAt(), NOW_MS)
    expect(
      rows.map((row) => {
        return row.thing.kind
      })
    ).toEqual(['leftOpen', 'leftOpen', 'leftOpen'])
    writeEvents(
      repo.path,
      '2026-12-13T09:30:00Z',
      newEvent('settled', { by: 'owner', event: blocked?.id, how: 'done' }),
      newEvent('settled', { by: 'owner', event: found?.id, how: 'dropped' })
    )
    const facts = factsAt()
    expect(valuesOf(inboxRows(facts, NOW_MS), 'name')).toEqual([put?.id])
    expect(goneWords(rows[1]!, facts)).toMatch(/^ci was done at \d\d:\d\d by you\.$/)
    expect(goneWords(rows[2]!, facts)).toMatch(/^a dead branch was dropped at \d\d:\d\d by you\.$/)
  })

  it('names a put-off row by what was put off, on one line and cut short', () => {
    const what = `Rework   the\ncolours ${'x'.repeat(60)}`
    writeEvents(repo.path, '2026-12-13T12:00:00Z', newEvent('deferred', { what, until: 'later' }))
    const label = inboxRows(factsAt(), NOW_MS)[0]?.label
    expect([label?.startsWith('Rework the colours x'), label?.endsWith('...'), label?.length]).toEqual([
      true,
      true,
      40,
    ])
  })

  it('lists an agent with no report and no sign of life for longer than SILENT_END_MS as one with no report', () => {
    writeScenario(repo.path)
    expect(
      inboxRows(factsAt(TWO_HOURS_LATER_MS), TWO_HOURS_LATER_MS).find((row) => {
        return row.name === 'a1'
      })?.pill
    ).toBe('no report')
  })

  it.todo(
    'should list an agent that ended without a report in At work after those at work, its title saying so, with its last sign and what it was doing'
  )
})

describe(pieceAgentState.name, () => {
  it('is at work while an agent showed a sign of life within SILENT_END_MS, ended after, and idle with no agent', () => {
    writeScenario(repo.path)
    const facts = factsAt(TWO_HOURS_LATER_MS)
    // there is one: the scenario opens one piece
    const piece = facts.pieces[0]!
    expect(pieceAgentState(piece, NOW_MS)).toBe('run')
    expect(pieceAgentState(piece, TWO_HOURS_LATER_MS)).toBe('ended')
    expect(pieceAgentState({ ...piece, agents: [] }, NOW_MS)).toBe('idle')
  })
})

describe(pieceAgentsWords.name, () => {
  it.todo('should count the agents of a piece, and of them those at work and those that ended without a report')
})

describe(rowAsNow.name, () => {
  it.todo(
    'should say of an open run with no sign of life for longer than SILENT_END_MS that it ended without a report'
  )
})

describe(activityRows.name, () => {
  it('loses no event: each is behind exactly one line, and each commit is a line', () => {
    writeScenario(repo.path)
    writeEvents(
      repo.path,
      '2026-12-13T12:40:00Z',
      newEvent('question-reworded', { of: 'Q1', question: 'Build it now?' })
    )
    const commit = { subject: 'first', body: 'Work: w-1-site\nTask: 1' }
    const facts = siteFacts(repo.path, { run: gitSaying([commit]), now: NOW_MS })
    const rows = activityRows(facts)
    const behind = rows.flatMap((row) => {
      return valuesOf(row.events, 'id') as string[]
    })
    expect(behind.toSorted()).toEqual((valuesOf(facts.events, 'id') as string[]).toSorted())
    expect(
      rows.filter((row) => {
        return row.kind === 'commit'
      })
    ).toHaveLength(1)
    expect(
      rows.find((row) => {
        return row.lead === 'Q1'
      })?.text
    ).toBe('Build it now?')
  })
})

describe(noTasksWords.name, () => {
  it('says there is no plan, or no task line in the plan, and where the design is when there is one', () => {
    expect(noTasksWords({})).toMatch(/^No plan yet: .*line each\.$/)
    expect(noTasksWords({ plan: 'p.md' })).toMatch(/^The plan has no .*lines\.$/)
    expect(noTasksWords({ plan: 'p.md', design: 'd.md' })).toMatch(/lines\. Its design is under Design \(d\)\.$/)
    expect(noTasksWords({ design: 'd.md' })).toMatch(/^No plan yet: .*Design \(d\)\.$/)
  })
})

describe(proposalLawLabel.name, () => {
  it('gives a proposal of a new law no number in its row, and its form the next number, as the make form', () => {
    const proposal = (text: string) => {
      return newEvent('law-proposal', { change: 'new', text, reason: 'r' })
    }
    writeEvents(repo.path, '2026-12-13T12:00:00Z', proposal('a'), proposal('b'))
    const facts = factsAt()
    const labels = facts.open.proposals.map((event) => {
      return proposalLawLabel(event, facts)
    })
    expect(labels).toEqual(['LAW-1', 'LAW-1'])
    expect(valuesOf(lawRows(facts), 'label')).toEqual(['new', 'new'])
  })
})

describe(paperRows.name, () => {
  it('lists every paper the rule names, one that cannot be read with why', () => {
    writeScenario(repo.path)
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/2-notes.md', 'hi')
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/3-pic.png', '\0x')
    const facts = factsAt()
    // there is one: the scenario opens one piece
    const described = paperRows(facts.pieces[0]!).map((row) => {
      return `${row.pill}:${row.title}:${row.meta}:${row.note ?? ''}`
    })
    expect(described).toEqual([
      'paper:3-pic.png:2 bytes:is not text',
      'paper:2-notes.md:2 bytes:',
      'plan:1-plan.md:37 bytes:',
    ])
  })
})

describe(storyRows.name, () => {
  it("gives an agent's run the dispatch that sent it", () => {
    const work = 'w-1-site'
    writeEvents(
      repo.path,
      '2026-12-13T12:05:00Z',
      newEvent('agent-dispatched', { work, what: 'build', role: 'builder' })
    )
    writeScenario(repo.path)
    const facts = factsAt()
    // there is one: the scenario opens one piece
    const run = storyRows(facts.pieces[0]!, facts, NOW_MS).find((row) => {
      return row.name === 'a1'
    })
    expect(run?.thing).toMatchObject({ kind: 'run', dispatch: { type: 'agent-dispatched', what: 'build' } })
  })

  it.todo('should show an agent that ended without a report as no report, by its last sign, not pinned as at work')

  it('says of a law proposal, as of a question, whether it is open or how it was settled', () => {
    writeScenario(repo.path)
    const work = 'w-1-site'
    const [open, made] = writeEvents(
      repo.path,
      '2026-12-13T12:05:00Z',
      newEvent('law-proposal', { work, change: 'new', text: 'One.', reason: 'r' }),
      newEvent('law-proposal', { work, change: 'new', text: 'Two.', reason: 'r' })
    )
    writeEvents(repo.path, '2026-12-13T12:06:00Z', newEvent('settled', { event: made?.id, how: 'made-a-law' }))
    const facts = factsAt()
    // there is one: the scenario opens one piece
    const metaOf = (id: string | undefined) => {
      return storyRows(facts.pieces[0]!, facts, NOW_MS).find((row) => {
        return row.thing.kind === 'event' && row.thing.event.id === id
      })?.meta
    }
    expect([metaOf(open?.id), metaOf(made?.id)]).toEqual(['open', 'made into a law'])
  })
})

describe(goneWords.name, () => {
  it('says how a row that left the Inbox was settled, when and by whom, and that a piece was closed', () => {
    writeScenario(repo.path)
    const facts = factsAt()
    // there are both: the scenario asks the question and opens the piece
    const [question, piece] = [inboxRows(facts, NOW_MS)[0]!, inboxRows(facts, NOW_MS)[3]!]
    const event = facts.open.questions[0]?.asked.id
    writeEvents(
      repo.path,
      '2026-12-13T12:20:00Z',
      newEvent('settled', { by: 'owner', event, how: 'made-a-law', answer: 'yes' })
    )
    expect(goneWords(question, factsAt())).toMatch(/^Q1 was made into a law at \d\d:\d\d by you: yes\.$/)
    expect(goneWords(piece, factsAt())).toBe('w-1 was closed.')
  })
})

describe(matterDetailOf.name, () => {
  it('reads a thing put off by when it is put off to', () => {
    writeScenario(repo.path)
    const facts = factsAt()
    const details = inboxRows(facts, NOW_MS).map((row) => {
      return matterDetailOf(row, facts)
    })
    expect(details.at(-1)).toMatchObject({ headline: 'later', notes: ['Put off until 2026-12-30.'] })
  })

  it('should read a blocked thing by what it waits on and a found thing by where it was found', () => {
    writeEvents(
      repo.path,
      '2026-12-13T09:00:00Z',
      newEvent('blocked', { on: 'a run of ci' }),
      newEvent('found', { where: 'a.ts', what: 'a dead branch' })
    )
    const facts = factsAt()
    const details = inboxRows(facts, NOW_MS).map((row) => {
      return matterDetailOf(row, facts)
    })
    expect(details[0]).toMatchObject({
      headline: 'a run of ci',
      notes: ['The work waits on this.'],
      facts: [['Recorded', expect.stringMatching(/^\d\d:\d\d by the lead$/)]],
    })
    expect(details[1]).toMatchObject({ headline: 'a dead branch', notes: ['Found in a.ts.'] })
  })
})

describe(answerableOf.name, () => {
  it('answers a question by its options and a proposal by yes or no, and nothing else', () => {
    writeScenario(repo.path)
    const answerables = inboxRows(factsAt(), NOW_MS).map(answerableOf)
    expect(
      answerables.slice(0, 3).map((one) => {
        return one?.options.length
      })
    ).toEqual([2, 2, 2])
    expect(answerables[2]).toMatchObject({ number: 'Q3', isProposal: true })
    expect(answerables.slice(3)).toEqual([undefined, undefined, undefined])
  })

  it("marks Claude's pick by its word or its option before the reason that follows a colon", () => {
    const options = ['amber: a warning', 'red: an error']
    writeEvents(
      repo.path,
      '2026-12-13T12:00:00Z',
      newEvent('awaiting-owner', {
        question: 'By word?',
        options,
        says: ['amber', 'red'],
        pick: 'red: it alarms',
      }),
      newEvent('awaiting-owner', { question: 'By option?', options, pick: 'amber: a warning, so it waits' })
    )
    const picks = inboxRows(factsAt(), NOW_MS).map((row) => {
      return answerableOf(row)?.options.map((option) => {
        return option.isPick
      })
    })
    expect(picks.slice(0, 2)).toEqual([
      [false, true],
      [true, false],
    ])
  })

  it('marks one option at most: the whole text first, the part before a colon only when that finds none', () => {
    const options = ['yes: now', 'yes: later']
    writeEvents(
      repo.path,
      '2026-12-13T12:00:00Z',
      newEvent('awaiting-owner', { question: 'Whole?', options, pick: 'yes: later' }),
      newEvent('awaiting-owner', { question: 'Both by word?', options, pick: 'yes: because' })
    )
    const picks = inboxRows(factsAt(), NOW_MS).map((row) => {
      return answerableOf(row)?.options.map((option) => {
        return option.isPick
      })
    })
    expect(picks.slice(0, 2)).toEqual([
      [false, true],
      [false, false],
    ])
  })
})

describe(siteFacts.name, () => {
  it('should give each piece its definition, its stage and what it owes, and each task its title without its model, its model and split reason', () => {
    writeEvents(repo.path, '2026-12-13T12:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/1-plan.md', PLAN)
    writeEvents(repo.path, '2026-12-13T12:01:00Z', newEvent('work-opened', { work: 'w-2-bare', title: 'bare' }))
    writeFileIn(repo.path, '.work/2026-12-13-w-2-bare/1-plan.md', '### Task 1: Only\n')
    const [site, bare] = factsAt().pieces
    expect(site?.definition).toEqual({
      claudeReview: false,
      ownerReview: false,
      tasks: [
        { n: 1, title: 'First', model: 'opus' },
        { n: 2, title: 'Second', model: 'sonnet', split: 'scope' },
      ],
    })
    expect(site?.stage).toMatchObject({ kind: 'task', task: { n: 1 } })
    expect(site?.owed).toBe('task 1, First: a sub agent on opus whose brief begins Work: w-1-site.task-1')
    expect(
      site?.tasks.map(({ title, model, split }) => {
        return { title, model, split }
      })
    ).toEqual([
      { title: 'First', model: 'opus', split: undefined },
      { title: 'Second', model: 'sonnet', split: 'scope' },
    ])
    expect(bare?.definition).toBeUndefined()
    expect(bare?.stage.kind).toBe('no-definition')
    expect(bare?.owed).toContain('a definition, the head of its plan')
    expect(
      bare?.tasks.map(({ title, model }) => {
        return { title, model }
      })
    ).toEqual([{ title: 'Only', model: undefined }])
  })
})

describe('the stage of a piece in the Pieces group of the Inbox, and the model of a task on its page', () => {
  it('should give a piece row its stage beside its progress, none once closed, and a task row its model and split reason as its note', () => {
    writeEvents(repo.path, '2026-12-13T12:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/1-plan.md', PLAN)
    const row = inboxRows(factsAt(), NOW_MS).find((one) => {
      return one.group === 'pieces'
    })
    expect([row?.stage, row?.progress]).toEqual(['task 1', { done: 0, all: 2 }])
    // there is one: the piece has a plan
    const open = factsAt().pieces[0]!
    expect(
      taskRows(open).map((task) => {
        return task.note
      })
    ).toEqual(['opus', 'sonnet, split: scope'])
    writeEvents(
      repo.path,
      '2026-12-13T12:10:00Z',
      newEvent('work-closed', { work: 'w-1-site', outcome: 'given-up' })
    )
    const closed = factsAt().pieces[0]!
    expect(stageWords(closed)).toBe('')
    expect(
      inboxRows(factsAt(), NOW_MS).filter((one) => {
        return one.group === 'pieces'
      })
    ).toEqual([])
  })
})
