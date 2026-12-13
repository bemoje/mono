import { LAW_BOOK } from './helpers/workRepo'
import type { AgentActivity } from '../agents/agentActivity'
import type { LoggedCommit } from './helpers/workRepo'
import { agentsOfPiece } from '../agents/agentStatus'
import { openDispatchesWithNoPiece } from '../agents/agentStatus'
import { attentionOf } from '../status/attention'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatherStatus } from '../status/gatherStatus'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { eventOf } from './helpers/workRepo'
import { valuesOf } from './helpers/workRepo'
import { storedEvent } from './helpers/workRepo'
import { readAllAgentActivity } from '../database/liveTable'
import { shortenedText } from '../shortenedText'
import { statusText } from '../status/statusText'
import { useTempRepo } from './helpers/workRepo'
import { writeEvents } from './helpers/workRepo'
import { writeFile } from './helpers/workRepo'
import { saveAgentActivityAndPrune } from '../database/liveTable'

const repo = useTempRepo()
const NOW_MS = Date.parse('2026-12-13T12:00:00Z')
const PIECE_FOLDER = '.work/2026-12-12-w-3-site'
const COMMIT = { subject: 'one', body: 'Work: w-3-site\nTask: 1', files: ['a.ts'] }
const gathered = (commits: LoggedCommit[] = []) => {
  return gatherStatus(repo.path, { run: gitSaying(commits), laws: LAW_BOOK.laws, now: NOW_MS })
}
/** An open piece with a plan of two tasks, the second leaning on a law that does not exist. */
function openPieceWithPlan() {
  writeEvents(repo.path, '2026-12-12T10:00:00', eventOf('work-opened', { work: 'w-3-site', title: 'site' }))
  writeFile(repo.path, `${PIECE_FOLDER}/1-plan.md`, '### Task 1: First\n### Task 2: Second\nSee LAW-9.\n')
}

describe('agents', () => {
  const joined = storedEvent('1', '2026-12-12T10:00:00Z', {
    type: 'agent-joined',
    work: 'w',
    agent: 'a1',
    role: 'r',
  })
  const report = { type: 'agent-reported', work: 'w', agent: 'a1', did: 'done' }
  const reported = storedEvent('2', '2026-12-12T10:05:00Z', report)

  it('agentsOfPiece says an agent reported when a report came, even before its joining, and at work again after a sign', () => {
    expect(agentsOfPiece([joined], 'w')[0]).toMatchObject({ id: 'a1', reported: false })
    expect(agentsOfPiece([reported, joined], 'w')[0]).toMatchObject({ reported: true, did: 'done' })
    const signAt = (time: string) => {
      return () => {
        return time
      }
    }
    expect(agentsOfPiece([joined, reported], 'w', signAt('2026-12-12T10:06:00Z'))[0]?.reported).toBe(true)
    expect(agentsOfPiece([joined, reported], 'w', signAt('2026-12-12T10:09:00Z'))[0]?.reported).toBe(false)
  })

  it('openDispatchesWithNoPiece lists a dispatch no report answered, not one older than a day or one a report answered', () => {
    const dispatch = (id: string, at: string, kind: string) => {
      return storedEvent(id, at, { type: 'agent-dispatched', what: id, kind })
    }
    const events = [
      dispatch('old', '2026-12-10T10:00:00Z', 'Other'),
      dispatch('d1', '2026-12-12T10:00:00Z', 'Explore'),
      dispatch('d2', '2026-12-12T10:01:00Z', 'Explore'),
      storedEvent('r', '2026-12-12T10:05:00Z', { ...report, work: undefined, kind: 'Explore' }),
    ]
    expect(valuesOf(openDispatchesWithNoPiece(events, Date.parse('2026-12-12T12:00:00Z')), 'id')).toEqual(['d2'])
  })
})

describe(gatherStatus.name, () => {
  it('gathers a piece with its plan, tasks, commits, papers and the stale citation of a law; git failing gives none', () => {
    openPieceWithPlan()
    // there is one: openPieceWithPlan opens it
    const piece = gathered([COMMIT, { subject: 'two', body: 'Work: w-3-site' }]).pieces[0]!
    expect(valuesOf(piece.tasks, 'state')).toEqual(['done', 'todo'])
    expect(valuesOf(piece.commits, 'subject')).toEqual(['one', 'two'])
    expect(valuesOf(piece.commitsWithNoTask, 'subject')).toEqual(['two'])
    expect([piece.files, valuesOf(piece.papers, 'name')]).toEqual([['a.ts'], ['1-plan.md']])
    expect(gathered([COMMIT]).staleCitations[0]).toMatch(/1-plan\.md:3: LAW-9 does not exist$/)
    const noGit = () => {
      throw new Error('no git')
    }
    const failing = gatherStatus(repo.path, { run: noGit, laws: [], now: NOW_MS })
    expect([failing.pieces.length, failing.repo]).toEqual([1, undefined])
  })
})

describe(attentionOf.name, () => {
  it('names a piece whose tasks are all done, a commit with no Task line, a stale citation, an owner thing open a day', () => {
    writeEvents(
      repo.path,
      '2026-12-10T10:00:00Z',
      eventOf('awaiting-owner', { question: 'Ship?', options: ['a'] })
    )
    openPieceWithPlan()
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

describe(statusText.name, () => {
  it('gives Up next by its place, a question that holds something up first, a piece in one line, what is put off', () => {
    openPieceWithPlan()
    const options = ['a']
    writeEvents(
      repo.path,
      '2026-12-12T11:00:00Z',
      eventOf('order-set', { list: ['w-3-site task 1: done', 'build the rest'] }),
      eventOf('awaiting-owner', { question: 'Quiet one?', options, pick: 'a' }),
      eventOf('awaiting-owner', { question: 'Loud one?', options, holdsUp: 'task 2' }),
      eventOf('deferred', { what: 'later thing', until: '2026-12-30' })
    )
    const text = statusText(gathered([COMMIT]))
    expect(text.indexOf('Loud one?')).toBeLessThan(text.indexOf('Quiet one?'))
    expect(text).toContain('2. build the rest')
    expect(text).toContain('- w-3-site: site (tasks 1 of 2 done; commits 1)')
    expect(text).toContain('- later thing (until 2026-12-30)')
  })

  it('stays under 7,500 characters and says how many more the site has', () => {
    const question = (n: number) => {
      return eventOf('awaiting-owner', { question: `${'x'.repeat(150)} ${n}`, options: ['a'] })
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
    expect(text).toContain('- blocked: on a run')
    expect(text).not.toContain('and 0 more')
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

describe(saveAgentActivityAndPrune.name, () => {
  const entry = (at: string, more: Partial<AgentActivity> = {}): AgentActivity => {
    return { at, worktree: '', start: 'abc', commits: 0, files: [], ...more }
  }

  it('keeps the newer entry with the files either says were written, and a worktree over a newer main checkout', () => {
    saveAgentActivityAndPrune(
      repo.path,
      { agent: 'a1', activity: entry('2026-12-13T10:00:05.000Z', { written: ['b.ts'] }) },
      NOW_MS
    )
    saveAgentActivityAndPrune(
      repo.path,
      { agent: 'a1', activity: entry('2026-12-13T10:00:01.000Z', { written: ['a.ts'] }) },
      NOW_MS
    )
    expect(readAllAgentActivity(repo.path).a1).toMatchObject({
      at: '2026-12-13T10:00:05.000Z',
      written: ['a.ts', 'b.ts'],
    })
    saveAgentActivityAndPrune(
      repo.path,
      { agent: 'a2', activity: entry('2026-12-13T10:00:00.000Z', { worktree: '.claude/w' }) },
      NOW_MS
    )
    saveAgentActivityAndPrune(repo.path, { agent: 'a2', activity: entry('2026-12-13T10:00:09.000Z') }, NOW_MS)
    expect(readAllAgentActivity(repo.path).a2?.worktree).toBe('.claude/w')
  })
})
