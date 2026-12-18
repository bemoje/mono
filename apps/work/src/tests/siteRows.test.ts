import { SILENT_END_MS } from '../agents/agentStatus'
import type { SiteAgent } from '../server/siteFacts'
import { activityRows } from '../../site/src/utils/activityRows'
import { clockTime } from '../../site/src/utils/times'
import { whenWords } from '../../site/src/utils/times'
import { saveAgentActivityAndPrune } from '../database/liveTable'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { noSubtasksWords } from '../../site/src/utils/workRows'
import { paperRows } from '../../site/src/utils/workRows'
import { storyRows } from '../../site/src/utils/workRows'
import { stageWords } from '../../site/src/utils/workLook'
import { subtaskRows } from '../../site/src/utils/workRows'
import { workAgentState } from '../../site/src/utils/workLook'
import { workAgentsWords } from '../../site/src/utils/workLook'
import { rowAsNow } from '../../site/src/utils/activityRows'
import { answerableOf } from '../../site/src/utils/answerable'
import { goneWords } from '../../site/src/utils/settlements'
import { matterDetailOf } from '../../site/src/utils/matterDetails'
import { inboxRows } from '../../site/src/utils/inboxRows'
import { taskRows } from '../../site/src/utils/taskRows'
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
  it.skip('should show the open tasks in the Inbox')
  it.skip('should list the agents of the open tasks among those running, each with the name of its task')

  it('lists the groups as INBOX_GROUPS orders them: Needs you by what holds work up first, Works, Running, Left open oldest first', () => {
    writeScenario(repo.path)
    const rows = inboxRows(factsAt(), NOW_MS)
    const described = rows.map((row) => {
      return withoutId(`${row.group}:${row.name}:${row.pill}`)
    })
    expect(described.join()).toBe(
      'needs:Q1:holds up,needs:Q2:you do,needs:Q3:new law?,works:w-1:running,running:a1:running,left:id:put off'
    )
    expect(valuesOf(rows, 'needsYou')).toEqual([true, true, true, false, false, false])
    expect(
      rows.find((row) => {
        return row.group === 'works'
      })?.progress
    ).toEqual({ done: 0, all: 4 })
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

  it('should list an agent that ended without a report in Running after those running, its title saying so, with its last sign and what it was doing', () => {
    writeScenario(repo.path)
    const lastSignAt = '2026-12-13T11:10:00Z'
    writeEvents(
      repo.path,
      '2026-12-13T11:00:00Z',
      newEvent('agent-joined', { by: 'hook', work: 'w-1-site', agent: 'a3', role: 'explorer' })
    )
    // the owner interrupted it in the middle of a call: its row still has `doing`
    const doing = { what: 'running the tests', since: lastSignAt }
    const activity = { at: lastSignAt, worktree: '', start: 'abc', commits: 0, files: [], doing }
    saveAgentActivityAndPrune(repo.path, { agent: 'a3', activity }, NOW_MS)
    const rows = inboxRows(factsAt(), NOW_MS).filter((row) => {
      return row.group === 'running'
    })
    expect(valuesOf(rows, 'name')).toEqual(['a1', 'a3'])
    expect(rows[1]).toMatchObject({ pill: 'no report', tone: 'quiet', at: lastSignAt })
    expect(rows[1]?.title).toBe(
      `Ended without a report, its last sign ${whenWords(NOW_MS, lastSignAt)}: running the tests`
    )
    expect(rows[1]?.title).not.toMatch(/now/i)
    expect(rows[1]).not.toHaveProperty('changes')
    expect(rows[0]?.pill).toBe('running')
  })
})

describe(workAgentState.name, () => {
  it('is running while an agent showed a sign of life within SILENT_END_MS, ended after, and idle with no agent', () => {
    writeScenario(repo.path)
    const facts = factsAt(TWO_HOURS_LATER_MS)
    // there is one: the scenario opens one work
    const work = facts.works[0]!
    expect(workAgentState(work, NOW_MS)).toBe('run')
    expect(workAgentState(work, TWO_HOURS_LATER_MS)).toBe('ended')
    expect(workAgentState({ ...work, agents: [] }, NOW_MS)).toBe('idle')
  })
})

describe(workAgentsWords.name, () => {
  const work = () => {
    writeScenario(repo.path)
    // there is one: the scenario opens one work
    return factsAt().works[0]!
  }
  const SIGN_AT = '2026-12-13T12:00:00Z'
  const SIGN_MS = Date.parse(SIGN_AT)
  const agent = (id: string, fields: Partial<SiteAgent> = {}): SiteAgent => {
    return { id, role: 'r', joinedAt: SIGN_AT, lastSignAt: SIGN_AT, hasBrief: false, hasReport: false, ...fields }
  }
  const wordsOf = (agents: readonly SiteAgent[], now: number) => {
    return workAgentsWords({ ...work(), agents }, now)
  }

  it('should count the agents of a work, and of them those running and those that ended without a report', () => {
    const reportedAgent = agent('a3', { reportedAt: '2026-12-13T12:05:00Z' })
    const silent = agent('a2', { lastSignAt: '2026-12-13T09:00:00Z' })
    expect(wordsOf([], SIGN_MS)).toBe('none')
    expect(wordsOf([reportedAgent], SIGN_MS)).toBe('1, all reported')
    expect(wordsOf([agent('a1'), reportedAgent], SIGN_MS)).toBe('2, 1 running')
    expect(wordsOf([silent, reportedAgent], SIGN_MS)).toBe('2, 1 ended without a report')
    expect(wordsOf([agent('a1'), silent, reportedAgent], SIGN_MS)).toBe('3, 1 running, 1 ended without a report')
  })

  it('should say running for an agent silent for exactly SILENT_END_MS, and ended a millisecond after', () => {
    expect(wordsOf([agent('a1')], SIGN_MS + SILENT_END_MS)).toBe('1, 1 running')
    expect(wordsOf([agent('a1')], SIGN_MS + SILENT_END_MS + 1)).toBe('1, 1 ended without a report')
  })
})

describe(rowAsNow.name, () => {
  const openRun = () => {
    writeScenario(repo.path)
    const facts = factsAt()
    const row = activityRows(facts).find((one) => {
      return one.run?.agent === 'a1'
    })
    // there is one: the scenario joins a1 and it has not reported
    return { facts, row: row!, sentMs: Date.parse(row!.run!.sentAt) }
  }

  it('should say of an open run with no sign of life for longer than SILENT_END_MS that it ended without a report', () => {
    const { facts, row, sentMs } = openRun()
    const sent = clockTime(row.run!.sentAt)
    expect(rowAsNow(row, facts, sentMs + SILENT_END_MS)).toEqual({ tone: row.tone, text: `sent ${sent}, running` })
    expect(rowAsNow(row, facts, sentMs + SILENT_END_MS + 1)).toEqual({
      tone: 'quiet',
      text: `sent ${sent}, ended without a report, its last sign ${sent}`,
    })
  })

  it('should count the silence from the last row of live of the agent, and leave a reported run and unknown facts as they were', () => {
    const { row, sentMs } = openRun()
    const signAt = new Date(sentMs + 60 * 60_000).toISOString()
    const activity = { at: signAt, worktree: '', start: 'abc', commits: 0, files: [] }
    saveAgentActivityAndPrune(repo.path, { agent: 'a1', activity }, NOW_MS)
    const facts = factsAt()
    const signMs = Date.parse(signAt)
    expect(rowAsNow(row, facts, signMs + SILENT_END_MS).text).toMatch(/, running$/)
    expect(rowAsNow(row, facts, signMs + SILENT_END_MS + 1).text).toContain(`its last sign ${clockTime(signAt)}`)
    expect(rowAsNow(row, undefined, signMs + 10 * SILENT_END_MS)).toEqual({ tone: row.tone, text: row.text })
    const reportedRow = activityRows(facts).find((one) => {
      return one.run?.agent === 'a2'
    })
    // there is one: the scenario joins a2 and it has reported
    expect(rowAsNow(reportedRow!, facts, signMs + 10 * SILENT_END_MS)).toEqual({
      tone: reportedRow!.tone,
      text: reportedRow!.text,
    })
  })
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
  it.skip('should say the gate and the short sha of a gate pass in its line')
})

describe(taskRows.name, () => {
  it.skip('should list open tasks and those closed in the week, newest first')
  it.skip('should show a closed task dim and a task with a commit by its count of commits')
})

describe(noSubtasksWords.name, () => {
  it('says there are no subtasks yet and where they come from, and where the design is when there is one', () => {
    expect(noSubtasksWords({})).toMatch(/^No subtasks yet: .*lines of its spec\.$/)
    expect(noSubtasksWords({ design: 'd.md' })).toMatch(/lines of its spec\. Its design is under Design \(d\)\.$/)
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
    // there is one: the scenario opens one work
    const described = paperRows(facts.works[0]!).map((row) => {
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
  it.skip("should make a task's story of its agents, commits, gate passes and events")
  it.skip('should show the gate passes of a work in its story and a gate log among its papers')
  it.skip('should name the spec of a work a spec among its papers')

  it("gives an agent's run the dispatch that sent it", () => {
    const work = 'w-1-site'
    writeEvents(
      repo.path,
      '2026-12-13T12:05:00Z',
      newEvent('agent-dispatched', { work, what: 'build', role: 'builder' })
    )
    writeScenario(repo.path)
    const facts = factsAt()
    // there is one: the scenario opens one work
    const run = storyRows(facts.works[0]!, facts, NOW_MS).find((row) => {
      return row.name === 'a1'
    })
    expect(run?.thing).toMatchObject({ kind: 'run', dispatch: { type: 'agent-dispatched', what: 'build' } })
  })

  it('should show an agent that ended without a report as no report, by its last sign, not pinned as running', () => {
    writeScenario(repo.path)
    const work = 'w-1-site'
    const lastSignAt = '2026-12-13T12:20:00Z'
    const activity = { at: lastSignAt, worktree: '', start: 'abc', commits: 0, files: [] }
    saveAgentActivityAndPrune(repo.path, { agent: 'a1', activity }, NOW_MS)
    writeEvents(
      repo.path,
      '2026-12-13T13:00:00Z',
      newEvent('found', { work, where: 'a.ts', what: 'a dead branch' })
    )
    writeEvents(
      repo.path,
      '2026-12-13T14:20:00Z',
      newEvent('agent-joined', { work, by: 'hook', agent: 'a4', role: 'tester' })
    )
    const facts = factsAt(TWO_HOURS_LATER_MS)
    // there is one: the scenario opens one work
    const rows = storyRows(facts.works[0]!, facts, TWO_HOURS_LATER_MS)
    const indexOf = (isRow: (row: (typeof rows)[number]) => boolean) => {
      return rows.findIndex(isRow)
    }
    const ended =
      rows[
        indexOf((row) => {
          return row.name === 'a1'
        })
      ]
    expect(ended).toMatchObject({ pill: 'no report', tone: 'quiet', isNow: false, at: lastSignAt })
    expect(ended).not.toHaveProperty('since')
    expect(rows[0]).toMatchObject({ name: 'a4', pill: 'running', isNow: true })
    const foundIndex = indexOf((row) => {
      return row.thing.kind === 'event' && row.thing.event.type === 'found'
    })
    expect(foundIndex).toBeGreaterThan(0)
    expect(
      indexOf((row) => {
        return row.name === 'a1'
      })
    ).toBeGreaterThan(foundIndex)
  })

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
    // there is one: the scenario opens one work
    const metaOf = (id: string | undefined) => {
      return storyRows(facts.works[0]!, facts, NOW_MS).find((row) => {
        return row.thing.kind === 'event' && row.thing.event.id === id
      })?.meta
    }
    expect([metaOf(open?.id), metaOf(made?.id)]).toEqual(['open', 'made into a law'])
  })
})

describe(goneWords.name, () => {
  it('says how a row that left the Inbox was settled, when and by whom, and that a work was closed', () => {
    writeScenario(repo.path)
    const facts = factsAt()
    // there are both: the scenario asks the question and opens the work
    const [question, work] = [inboxRows(facts, NOW_MS)[0]!, inboxRows(facts, NOW_MS)[3]!]
    const event = facts.open.questions[0]?.asked.id
    writeEvents(
      repo.path,
      '2026-12-13T12:20:00Z',
      newEvent('settled', { by: 'owner', event, how: 'made-a-law', answer: 'yes' })
    )
    expect(goneWords(question, factsAt())).toMatch(/^Q1 was made into a law at \d\d:\d\d by you: yes\.$/)
    expect(goneWords(work, factsAt())).toBe('w-1 was closed.')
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
  it('should give each work its definition, its stage and what it owes, and each subtask its title without its model, its kind and its model or gate', () => {
    writeEvents(repo.path, '2026-12-13T12:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/1-plan.md', PLAN)
    const [site] = factsAt().works
    expect(site?.definition).toEqual({
      subtasks: [
        { n: 1, title: 'First', kind: 'build', model: 'opus' },
        { n: 2, title: 'Second', kind: 'build', model: 'sonnet' },
        { n: 3, title: 'Tests', kind: 'tests' },
        { n: 4, title: 'Gate', kind: 'gate', gate: 'prepush' },
      ],
    })
    expect(site?.stage).toMatchObject({ kind: 'subtask', subtask: { n: 1 } })
    expect(site?.owed).toContain(
      'subtask 1 (build), First: a sub agent on opus whose brief begins Work: w-1-site.subtask-1'
    )
    expect(
      site?.subtasks.map(({ title, kind, model, gate }) => {
        return { title, kind, model, gate }
      })
    ).toEqual([
      { title: 'First', kind: 'build', model: 'opus', gate: undefined },
      { title: 'Second', kind: 'build', model: 'sonnet', gate: undefined },
      { title: 'Tests', kind: 'tests', model: undefined, gate: undefined },
      { title: 'Gate', kind: 'gate', model: undefined, gate: 'prepush' },
    ])
  })

  it.skip('should give each work the definition of its spec.md before an old plan')
})

describe('the stage of a work in the Works group of the Inbox, and the model of a subtask on its page', () => {
  it('should give a work row its stage beside its progress, none once closed, and a subtask row its model or gate as its note', () => {
    writeEvents(repo.path, '2026-12-13T12:00:00Z', newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    writeFileIn(repo.path, '.work/2026-12-13-w-1-site/1-plan.md', PLAN)
    const row = inboxRows(factsAt(), NOW_MS).find((one) => {
      return one.group === 'works'
    })
    expect([row?.stage, row?.progress]).toEqual(['subtask 1', { done: 0, all: 4 }])
    // there is one: the work has a plan
    const open = factsAt().works[0]!
    expect(
      subtaskRows(open).map((subtask) => {
        return subtask.note
      })
    ).toEqual(['opus', 'sonnet', undefined, 'gate: yarn prepush'])
    writeEvents(
      repo.path,
      '2026-12-13T12:10:00Z',
      newEvent('work-closed', { work: 'w-1-site', outcome: 'given-up' })
    )
    const closed = factsAt().works[0]!
    expect(stageWords(closed)).toBe('')
    expect(
      inboxRows(factsAt(), NOW_MS).filter((one) => {
        return one.group === 'works'
      })
    ).toEqual([])
  })
})
