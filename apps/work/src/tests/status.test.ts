import { BLANK_SUBTASK_HEADING } from '../works/planSubtasks'
import { SILENT_END_MS } from '../agents/agentStatus'
import { LAW_BOOK } from './helpers/fixtures'
import type { LoggedCommit } from './helpers/fixtures'
import { agentStateAt } from '../agents/agentStatus'
import { agentsOfWork } from '../agents/agentStatus'
import { attentionLines } from '../status/attention'
import { attentionOf } from '../status/attention'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatherStatus } from '../status/gatherStatus'
import fs from 'node:fs'
import { gitSaying } from './helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import path from 'node:path'
import { saveAgentActivityAndPrune } from '../database/liveTable'
import { valuesOf } from './helpers/assertions'
import { storedEvent } from './helpers/fixtures'
import { shortenedText } from '../shortenedText'
import { statusText } from '../status/statusText'
import { useTempRepo } from './helpers/tempRepo'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const WORK_FOLDER = '.work/2026-12-12-w-3-site'
const COMMIT = { subject: 'one', body: 'Work: w-3-site\nTask: 1', files: ['a.ts'] }
const gathered = (commits: LoggedCommit[] = []) => {
  return gatherStatus(repo.path, { run: gitSaying(commits), laws: LAW_BOOK.laws, now: NOW_MS })
}
/** An open work with a plan of two subtasks, the second leaning on a law that does not exist. */
function openWorkWithPlan() {
  writeEvents(repo.path, '2026-12-12T10:00:00Z', newEvent('work-opened', { work: 'w-3-site', title: 'site' }))
  writeFileIn(repo.path, `${WORK_FOLDER}/1-plan.md`, '### Task 1: First\n### Task 2: Second\nSee LAW-9.\n')
}

const joined = storedEvent('1', '2026-12-12T10:00:00Z', {
  type: 'agent-joined',
  work: 'w',
  agent: 'a1',
  role: 'r',
})
const report = { type: 'agent-reported', work: 'w', agent: 'a1', did: 'done' }
const reported = storedEvent('2', '2026-12-12T10:05:00Z', report)

describe(agentsOfWork.name, () => {
  it('gives an agent its report, even one before its joining, and its last sign: its row of live, else its join', () => {
    expect(agentsOfWork([joined], 'w')[0]).toMatchObject({ id: 'a1', lastSignAt: joined.at })
    expect(agentsOfWork([reported, joined], 'w')[0]).toMatchObject({ reportedAt: reported.at, did: 'done' })
    const live = () => {
      return { at: '2026-12-12T10:09:00Z', worktree: '.claude/worktrees/x' }
    }
    expect(agentsOfWork([joined], 'w', live)[0]).toMatchObject({
      lastSignAt: live().at,
      worktree: live().worktree,
    })
  })
})

describe(agentStateAt.name, () => {
  it('says an agent reported when a report came, and running again after a sign of life well after it', () => {
    const stateWithSignAt = (lastSignAt: string) => {
      return agentStateAt({ lastSignAt, reportedAt: reported.at }, Date.parse('2026-12-12T10:10:00Z'))
    }
    expect(stateWithSignAt('2026-12-12T10:06:00Z')).toBe('reported')
    expect(stateWithSignAt('2026-12-12T10:09:00Z')).toBe('running')
  })

  it('should keep an agent with no report running for SILENT_END_MS with no sign of life, and end it a millisecond after', () => {
    const agent = { lastSignAt: joined.at }
    const signMs = Date.parse(joined.at)
    expect(
      [signMs, signMs + SILENT_END_MS, signMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'running', 'ended'])
  })

  it('should count the silence from its row of live and not from its join, on both sides of SILENT_END_MS', () => {
    const rowAt = new Date(Date.parse(joined.at) + SILENT_END_MS).toISOString()
    // there is one: the join is of the work
    const agent = agentsOfWork([joined], 'w', () => {
      return { at: rowAt }
    })[0]!
    const rowMs = Date.parse(rowAt)
    expect(
      [rowMs + SILENT_END_MS, rowMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'ended'])
  })

  it('should make an ended agent running again on a new sign of life', () => {
    const now = Date.parse(joined.at) + SILENT_END_MS + 60_000
    // there is one: the join is of the work
    const silent = agentsOfWork([joined], 'w')[0]!
    const signOfLife = () => {
      return { at: new Date(now - 1000).toISOString() }
    }
    // there is one: the join is of the work
    const revived = agentsOfWork([joined], 'w', signOfLife)[0]!
    expect([agentStateAt(silent, now), agentStateAt(revived, now)]).toEqual(['ended', 'running'])
  })

  it('should make an agent sent on after its report, then silent for over SILENT_END_MS, reported again', () => {
    const sentOnAt = new Date(Date.parse(reported.at) + 10 * 60_000).toISOString()
    const agent = { lastSignAt: sentOnAt, reportedAt: reported.at }
    const sentOnMs = Date.parse(sentOnAt)
    expect(
      [sentOnMs, sentOnMs + SILENT_END_MS, sentOnMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'running', 'reported'])
  })

  it('should keep an agent that reported and sent no sign after as reported, however long ago', () => {
    const agent = { lastSignAt: joined.at, reportedAt: reported.at }
    expect(agentStateAt(agent, Date.parse(reported.at) + 10 * SILENT_END_MS)).toBe('reported')
  })
})

describe(gatherStatus.name, () => {
  it('gathers a work with its plan, subtasks, commits, papers and the stale citation of a law; git failing gives none', () => {
    openWorkWithPlan()
    // there is one: openWorkWithPlan opens it
    const work = gathered([COMMIT, { subject: 'two', body: 'Work: w-3-site' }]).works[0]!
    expect(valuesOf(work.subtasks, 'state')).toEqual(['done', 'todo'])
    expect(valuesOf(work.commits, 'subject')).toEqual(['one', 'two'])
    expect(valuesOf(work.commitsWithNoSubtask, 'subject')).toEqual(['two'])
    expect([work.files, valuesOf(work.papers, 'name')]).toEqual([['a.ts'], ['1-plan.md']])
    expect(gathered([COMMIT]).staleCitations[0]).toMatch(/1-plan\.md:3: LAW-9 does not exist$/)
    const noGit = () => {
      throw new Error('no git')
    }
    const failing = gatherStatus(repo.path, { run: noGit, laws: [], now: NOW_MS })
    expect([failing.works.length, failing.repo]).toEqual([1, undefined])
  })

  it('should count the placeholder line of a blank plan as no subtask', () => {
    writeEvents(repo.path, '2026-12-12T10:00:00Z', newEvent('work-opened', { work: 'w-3-site', title: 'site' }))
    writeFileIn(repo.path, `${WORK_FOLDER}/1-plan.md`, `# site\n\n${BLANK_SUBTASK_HEADING}\n`)
    // there is one: the event opens it
    expect(gathered().works[0]?.subtasks).toEqual([])
  })
})

describe(attentionOf.name, () => {
  it('names a work whose subtasks are all done, a commit with no Subtask line, a stale citation, an owner thing open a day', () => {
    writeEvents(
      repo.path,
      '2026-12-10T10:00:00Z',
      newEvent('awaiting-owner', { question: 'Ship?', options: ['a'] })
    )
    openWorkWithPlan()
    const done = { subject: 'two', body: 'Work: w-3-site\nTask: 2' }
    const items = attentionOf(gathered([COMMIT, done, { subject: 'loose', body: 'Work: w-3-site' }]), NOW_MS)
    expect(valuesOf(items, 'who')).toEqual(['lead', 'lead', 'lead', 'owner'])
    expect(
      valuesOf(items, 'key').map((key) => {
        return String(key).split(':')[0]
      })
    ).toEqual(['close', 'no-task', 'cite', 'settle'])
    expect(items[1]?.say).toMatch(/^commit 0303030 \("loose"\).* --commit 0303030 /)
    expect(items.at(-1)?.say).toContain('Q1, open since 2026-12-10: Ship?')
  })
})

describe('an agent that ended without a report', () => {
  const LAST_SIGN_AT = '2026-12-13T11:00:00Z'
  const WORKTREE = '.claude/worktrees/x'
  const joinAgent = (agent: string, role: string, work?: string, at = '2026-12-13T10:00:00Z') => {
    writeEvents(repo.path, at, newEvent('agent-joined', { ...(work ? { work } : {}), by: 'hook', agent, role }))
  }
  const signOfLifeAt = (agent: string, at: string, worktree = '') => {
    const activity = { at, worktree, start: 'abc', commits: 0, files: [] }
    saveAgentActivityAndPrune(repo.path, { agent, activity }, NOW_MS)
  }
  const endedItems = () => {
    return attentionOf(gathered(), NOW_MS).filter((item) => {
      return item.key.startsWith('ended:')
    })
  }

  it('should give the lead a line for an agent of an open work: its name, its last sign, its worktree and the agent-reported command', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    fs.mkdirSync(path.join(repo.path, WORKTREE), { recursive: true })
    signOfLifeAt('a1', LAST_SIGN_AT, WORKTREE)
    const [item, ...others] = endedItems()
    expect(others).toEqual([])
    expect(item).toMatchObject({ who: 'lead', key: 'ended:a1', work: 'w-3-site' })
    expect(item?.say).toContain('the builder a1 of w-3-site ended without a report')
    expect(item?.say).toContain('its last sign 2026-12-13T11:00 UTC, its worktree .claude/worktrees/x')
    expect(item?.say).toContain('yarn work event agent-reported --agent a1 --did ... --needs ...')
  })

  it('should give no line for an agent that is silent for exactly SILENT_END_MS, and one for an agent a millisecond over', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    joinAgent('a2', 'reviewer', 'w-3-site')
    signOfLifeAt('a1', new Date(NOW_MS - SILENT_END_MS).toISOString())
    signOfLifeAt('a2', new Date(NOW_MS - SILENT_END_MS - 1).toISOString())
    expect(valuesOf(endedItems(), 'key')).toEqual(['ended:a2'])
  })

  it('should give the lead the line for an agent with no work too', () => {
    joinAgent('a2', 'explorer')
    const [item, ...others] = endedItems()
    expect(others).toEqual([])
    expect(item).toMatchObject({ who: 'lead', key: 'ended:a2' })
    expect(item).not.toHaveProperty('work')
    expect(item?.say).toMatch(/^the explorer a2 ended without a report \(its last sign 2026-12-13T10:00 UTC\)/)
  })

  it('should drop the line once an agent-reported of the agent is recorded', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    joinAgent('a2', 'explorer')
    expect(valuesOf(endedItems(), 'key')).toEqual(['ended:a1', 'ended:a2'])
    writeEvents(
      repo.path,
      '2026-12-13T11:30:00Z',
      newEvent('agent-reported', { work: 'w-3-site', agent: 'a1', did: 'built' }),
      newEvent('agent-reported', { agent: 'a2', did: 'looked' })
    )
    expect(endedItems()).toEqual([])
  })

  it('should give no line for an agent of a closed work', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    expect(endedItems()).toHaveLength(1)
    writeEvents(repo.path, '2026-12-13T11:30:00Z', newEvent('work-closed', { work: 'w-3-site', outcome: 'done' }))
    expect(endedItems()).toEqual([])
  })

  it('should leave its worktree out of the line when that folder is gone', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    signOfLifeAt('a1', LAST_SIGN_AT, WORKTREE)
    const [item] = endedItems()
    expect(item?.say).toContain('(its last sign 2026-12-13T11:00 UTC)')
    expect(item?.say).not.toContain('worktree')
  })

  it('should say in the status that it ended without a report, and count only the agents with no work that are running', () => {
    openWorkWithPlan()
    joinAgent('a1', 'builder', 'w-3-site')
    joinAgent('a2', 'explorer')
    joinAgent('a3', 'planner', undefined, '2026-12-13T11:50:00Z')
    const text = statusText(gathered())
    expect(text).toContain('agents: builder ended without a report')
    expect(text).toContain('- 1 agent(s) with no work running')
    expect(text).not.toContain('2 agent(s)')
  })
})

describe(statusText.name, () => {
  it('gives a question that holds something up first, a work in one line, what is left open with its date and id', () => {
    openWorkWithPlan()
    const options = ['a']
    writeEvents(
      repo.path,
      '2026-12-12T11:00:00Z',
      newEvent('awaiting-owner', { question: 'Quiet one?', options, pick: 'a' }),
      newEvent('awaiting-owner', { question: 'Loud one?', options, holdsUp: 'subtask 2' }),
      newEvent('deferred', { what: 'later thing', until: '2026-12-30' })
    )
    const text = statusText(gathered([COMMIT]))
    expect(text.indexOf('Loud one?')).toBeLessThan(text.indexOf('Quiet one?'))
    expect(text).toContain('- w-3-site: site (subtasks 1 of 2 done; commits 1)')
    expect(text).toMatch(/^- 2026-12-12 \d+-[0-9a-f]{8} put off: later thing \(until 2026-12-30\)$/m)
    expect(text).not.toContain('What comes next')
  })

  it('should list a blocked and a found thing in Left open with their dates and ids, oldest first, and no What comes next section', () => {
    writeEvents(repo.path, '2026-12-10T11:00:00Z', newEvent('found', { where: 'a.ts', what: 'a dead branch' }))
    writeEvents(repo.path, '2026-12-11T11:00:00Z', newEvent('blocked', { on: 'ci' }))
    writeEvents(repo.path, '2026-12-12T11:00:00Z', newEvent('deferred', { what: 'later thing', until: 'soon' }))
    const text = statusText(gathered())
    const section = text.slice(text.indexOf('## Left open'))
    const lines = section.split('\n').filter((line) => {
      return line.startsWith('- ')
    })
    expect(lines).toHaveLength(3)
    expect(lines[0]).toMatch(/^- 2026-12-10 \d+-[0-9a-f]{8} found: a\.ts: a dead branch$/)
    expect(lines[1]).toMatch(/^- 2026-12-11 \d+-[0-9a-f]{8} blocked: on ci$/)
    expect(lines[2]).toMatch(/^- 2026-12-12 \d+-[0-9a-f]{8} put off: later thing \(until soon\)$/)
    expect(text).not.toContain('What comes next')
  })

  it('should say none are left open when nothing is open', () => {
    expect(statusText(gathered())).toMatch(/## Left open\s+\(none\)/)
  })

  it('stays under 7,500 characters and says how many more the site has', () => {
    const question = (n: number) => {
      return newEvent('awaiting-owner', { question: `${'x'.repeat(150)} ${n}`, options: ['a'] })
    }
    writeEvents(
      repo.path,
      '2026-12-12T11:00:00Z',
      ...Array.from({ length: 80 }, (_, n) => {
        return question(n)
      })
    )
    const text = statusText(gathered())
    expect(text.length).toBeLessThanOrEqual(7500)
    expect(text).toMatch(/- and \d+ more on the site/)
  })

  it('says no "and 0 more" of a list shown whole in a room too small for it', () => {
    const doubt = (id: string) => {
      return storedEvent(id, '2026-12-12T11:00:00Z', { type: 'law-doubted', law: 1, missing: 'x'.repeat(3000) })
    }
    const blocked = storedEvent('3', '2026-12-12T11:00:00Z', { type: 'blocked', on: 'a run' })
    const text = statusText({ ...gathered(), events: [doubt('1'), doubt('2'), blocked] })
    expect(text).toContain('- 2026-12-12 3 blocked: on a run')
    expect(text).not.toContain('and 0 more')
  })
})

describe('the line about what is left open', () => {
  const leftOpenItems = () => {
    return attentionOf(gathered(), NOW_MS).filter((item) => {
      return item.key === 'left-open'
    })
  }

  it('should say nothing while the oldest thing left open is under 3 days old', () => {
    expect(leftOpenItems()).toEqual([])
    writeEvents(repo.path, '2026-12-11T12:00:00Z', newEvent('blocked', { on: 'ci' }))
    expect(leftOpenItems()).toEqual([])
    writeEvents(repo.path, '2026-12-10T12:00:00Z', newEvent('found', { where: 'a.ts', what: 'exactly 3 days' }))
    expect(leftOpenItems()).toEqual([])
  })

  it('should say nothing of a thing left open that was settled, however old', () => {
    const [old] = writeEvents(repo.path, '2026-12-01T12:00:00Z', newEvent('blocked', { on: 'ci' }))
    writeEvents(repo.path, '2026-12-02T12:00:00Z', newEvent('settled', { event: old?.id, how: 'done' }))
    expect(leftOpenItems()).toEqual([])
  })

  it('should give one line for a single thing that is a second over 3 days old', () => {
    writeEvents(repo.path, '2026-12-10T11:59:59Z', newEvent('deferred', { what: 'x', until: 'y' }))
    const [item] = leftOpenItems()
    expect(item).toMatchObject({ who: 'lead' })
    expect(item?.say).toMatch(/^1 left open for over 3 days .*, the oldest since 2026-12-10:/)
  })

  it('should give one line however many are left open, with their count and the date of the oldest', () => {
    writeEvents(repo.path, '2026-12-05T12:00:00Z', newEvent('found', { where: 'a.ts', what: 'x' }))
    writeEvents(repo.path, '2026-12-06T12:00:00Z', newEvent('blocked', { on: 'ci' }))
    writeEvents(repo.path, '2026-12-07T12:00:00Z', newEvent('deferred', { what: 'x', until: 'y' }))
    writeEvents(repo.path, '2026-12-12T12:00:00Z', newEvent('deferred', { what: 'new', until: 'y' }))
    const items = leftOpenItems()
    expect(items).toHaveLength(1)
    expect(items[0]?.say).toMatch(/^3 left open for over 3 days .*, the oldest since 2026-12-05:/)
    expect(attentionLines(items, 'lead')).toHaveLength(1)
    expect(attentionLines(items, 'owner')).toEqual([])
  })
})

describe(shortenedText.name, () => {
  it('cuts a text longer than the most to it, ending in ..., and leaves one as long as the most', () => {
    expect([shortenedText('abcdef', 5), shortenedText('abcde', 5), shortenedText('', 5)]).toEqual([
      'ab...',
      'abcde',
      '',
    ])
  })
})

describe('the stage in the status and in what needs attention', () => {
  const PLAN = '### Task 1: First (opus)\n### Task 2: Second (sonnet, split: scope)\n'
  const subtaskCommit = (subtask: number | string): LoggedCommit => {
    return { subject: `subtask ${subtask}`, body: `Work: w-3-site\nTask: ${subtask}` }
  }

  it('should end the line of an open work with what it owes next, and say it once a stage in what needs attention', () => {
    writeEvents(repo.path, '2026-12-12T10:00:00Z', newEvent('work-opened', { work: 'w-3-site', title: 'site' }))
    writeFileIn(repo.path, `${WORK_FOLDER}/1-plan.md`, PLAN)
    const line = (facts = gathered()) => {
      return statusText(facts)
        .split('\n')
        .find((one) => {
          return one.startsWith('- w-3-site:')
        })
    }
    expect(line()).toBe(
      '- w-3-site: site (subtasks 0 of 2 done). Next: subtask 1, First: a sub agent on opus whose brief begins Work: w-3-site.task-1'
    )
    const attention = (commits: LoggedCommit[]) => {
      return attentionOf(gathered(commits), NOW_MS).filter((item) => {
        return item.key.startsWith('close:')
      })
    }
    expect(attention([subtaskCommit(1)])).toEqual([])

    const subtasksDone = [subtaskCommit(1), subtaskCommit(2)]
    expect(line(gathered(subtasksDone))).toMatch(/\. Next: the tests: every it\.todo filled in/)
    const [atTests] = attention(subtasksDone)
    expect(atTests).toMatchObject({ who: 'lead', key: 'close:w-3-site:tests', work: 'w-3-site' })
    expect(atTests?.say).toContain('every subtask of w-3-site is done and it is still open; next: the tests')

    writeEvents(repo.path, '2026-12-13T10:00:00Z', newEvent('gate-passed', { gate: 'prepush', head: 'abc' }))
    const allDone = [...subtasksDone, subtaskCommit('tests')]
    expect(line(gathered(allDone))).toMatch(/\. Next: to be closed: yarn work close --work w-3-site$/)
    const [atClose] = attention(allDone)
    expect(atClose).toMatchObject({ key: 'close:w-3-site:ready-to-close' })
    expect(atClose?.say).toContain('next: to be closed: yarn work close --work w-3-site')
  })
})
