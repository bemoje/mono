import type { NewWorkEvent } from '../events/workEvents'
import { attentionLines } from '../status/statusAttention'
import { attentionOf } from '../status/statusAttention'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gatheredFacts } from './helpers/gatheredFacts'
import { it } from 'vitest'
import path from 'node:path'
import { useTempDir } from './helpers/useTempDir'
import { workFolder } from '../pieces/workNames'
import { writeEvents } from './helpers/gatheredFacts'

const T0 = '2026-12-12T10:00:00.000Z'
const T1 = '2026-12-12T10:10:00.000Z'
const NOW = '2026-12-12T12:00:00.000Z'
const TWO_DAYS_ON = '2026-12-14T12:00:00.000Z'

const OPENED: NewWorkEvent = { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' }
const JOINED: NewWorkEvent = { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'reviewer' }
const REPORTED: NewWorkEvent = { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent: 'a1', did: 'fine' }

describe(attentionOf.name, () => {
  const main = useTempDir()
  const writePlan = (openedAt: string) => {
    const folder = path.join(main.path, workFolder(openedAt, 'w-1-laws'))
    fs.mkdirSync(folder, { recursive: true })
    fs.writeFileSync(path.join(folder, 'plan.md'), '### Task 1: The list\n')
  }
  const attention = (now = NOW, commits: Parameters<typeof gatheredFacts>[2] = []) => {
    return attentionOf(gatheredFacts(main.path, now, commits), new Date(now))
  }

  it('should ask nothing of a checkout with nothing in it', () => {
    expect(attention()).toEqual([])
  })

  it('should name a commit of a piece with a plan that has no Task line, each once', () => {
    const [opened] = writeEvents(main.path, [{ at: T0, events: [OPENED] }])
    writePlan(opened!.at)
    const items = attention(NOW, [{ subject: 'feat: a thing', body: 'Work: w-1-laws', files: ['a.ts'] }])
    expect(items).toEqual([
      {
        who: 'lead',
        say: expect.stringMatching(
          /^commit 0000000000 \("feat: a thing"\) of w-1-laws has no Task: line/
        ) as string,
        key: `no-task:${'0'.repeat(40)}`,
        work: 'w-1-laws',
        rank: 2,
      },
    ])
  })

  it('should say a piece is ready to close when every task of its plan is done', () => {
    const [opened] = writeEvents(main.path, [{ at: T0, events: [OPENED] }])
    writePlan(opened!.at)
    const items = attention(NOW, [{ subject: 'feat: the list', body: 'Work: w-1-laws\nTask: 1', files: ['a.ts'] }])
    expect(items).toMatchObject([{ who: 'lead', key: 'close:w-1-laws', rank: 1 }])
    expect(items[0]?.say).toContain('yarn work close --work w-1-laws')
  })

  it('should say an agent has reported while nothing of its piece followed, and no more once something did', () => {
    writeEvents(main.path, [
      { at: T0, events: [OPENED, JOINED] },
      { at: T1, events: [REPORTED] },
    ])
    expect(attention()).toMatchObject([
      {
        who: 'lead',
        say: 'the reviewer a1 of w-1-laws has reported: read its report, and record what follows',
        rank: 1,
      },
    ])
    writeEvents(main.path, [{ at: T1, events: [{ type: 'note', by: 'lead', work: 'w-1-laws', text: 'read' }] }])
    expect(attention()).toEqual([])
  })

  it('should say nothing of a report of a closed piece, or of an agent at work again', () => {
    writeEvents(main.path, [
      { at: T0, events: [OPENED, JOINED] },
      { at: T1, events: [REPORTED, { type: 'work-closed', by: 'lead', work: 'w-1-laws', outcome: 'done' }] },
    ])
    expect(attention()).toEqual([])
  })

  it('should name a paper of an open piece that cites a law that does not stand', () => {
    const [opened] = writeEvents(main.path, [{ at: T0, events: [OPENED] }])
    const folder = workFolder(opened!.at, 'w-1-laws')
    fs.mkdirSync(path.join(main.path, folder), { recursive: true })
    fs.writeFileSync(path.join(main.path, folder, 'notes.md'), `As ${['LAW', 99].join('-')} asks.`)
    expect(attention()).toMatchObject([{ who: 'lead', rank: 3, key: expect.stringContaining('cite:') as string }])
  })

  it("should give the owner what is theirs to settle and open for over a day, the lead's first", () => {
    writeEvents(main.path, [
      {
        at: T0,
        events: [
          { type: 'awaiting-owner', by: 'lead', question: 'Now?', options: ['yes', 'no'] },
          { type: 'law-proposal', by: 'lead', change: 'new', text: 'A new law.', reason: 'why' },
          { type: 'law-doubted', by: 'lead', law: 2, missing: 'the check' },
          { type: 'law-broken', by: 'lead', law: 3, what: 'a token printed', done: 'told' },
          { type: 'deferred', by: 'lead', what: 'the docs', until: 'later' },
          OPENED,
          JOINED,
          REPORTED,
        ],
      },
    ])
    expect(attention()).toMatchObject([{ who: 'lead' }])
    const later = attention(TWO_DAYS_ON)
    expect(
      later.map((item) => {
        return [item.who, item.say]
      })
    ).toEqual([
      ['lead', 'the reviewer a1 of w-1-laws has reported: read its report, and record what follows'],
      ['owner', 'Q1, open since 2026-12-12: Now?'],
      ['owner', 'Q2, open since 2026-12-12: A new law.'],
      ['owner', 'law-doubted, open since 2026-12-12: LAW-2 is in doubt: the check'],
      ['owner', 'law-broken, open since 2026-12-12: LAW-3 was broken: a token printed'],
    ])
  })
})

describe(attentionLines.name, () => {
  const item = (n: number, who: string, rank: number, work?: string) => {
    return { who, say: `do ${n}`, key: `k${n}`, rank, ...(work ? { work } : {}) }
  }

  it("should give one reader's lines, the most urgent first, each with its piece", () => {
    const items = [item(1, 'lead', 3), item(2, 'owner', 1), item(3, 'lead', 1, 'w-1-laws')]
    expect(attentionLines(items, 'lead')).toEqual(['- do 3 [w-1-laws]', '- do 1'])
    expect(attentionLines(items, 'nobody')).toEqual([])
  })

  it('should give at most ten lines, then how many more there are', () => {
    const items = Array.from({ length: 12 }, (_, i) => {
      return item(i, 'lead', i)
    })
    const lines = attentionLines(items, 'lead')
    expect(lines).toHaveLength(11)
    expect(lines.at(-1)).toBe('and 2 more, said when these are fixed')
  })
})
