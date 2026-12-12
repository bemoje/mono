import type { NewWorkEvent } from '../events/workEvents'
import type { StatusRow } from '../page/statusPage'
import { attentionOf } from '../status/statusAttention'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gatheredFacts } from './helpers/gatheredFacts'
import { it } from 'vitest'
import path from 'node:path'
import { statusRows } from '../status/statusRows'
import { useTempDir } from './helpers/useTempDir'
import { workFolder } from '../pieces/workNames'
import { writeEvents } from './helpers/gatheredFacts'

const T0 = '2026-12-12T10:00:00.000Z'
const T1 = '2026-12-12T10:10:00.000Z'
const NOW = '2026-12-12T12:00:00.000Z'

const OPENED: NewWorkEvent = { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' }

describe(statusRows.name, () => {
  const main = useTempDir()
  const rowsOf = (commits: Parameters<typeof gatheredFacts>[2] = []): StatusRow[] => {
    const facts = gatheredFacts(main.path, NOW, commits)
    return statusRows(facts, attentionOf(facts, new Date(NOW)))
  }
  const of = (rows: readonly StatusRow[], tab: StatusRow['tab']) => {
    return rows.filter((row) => {
      return row.tab === tab
    })
  }
  const labels = (row: StatusRow) => {
    return row.blocks.map((sections) => {
      return sections.map((section) => {
        return section.label ?? ''
      })
    })
  }

  it('should make only the laws of a checkout with no events', () => {
    const rows = rowsOf()
    expect(
      rows.map((row) => {
        return [row.tab, row.id, row.group]
      })
    ).toEqual([
      ['laws', 'LAW-1', 'standing'],
      ['laws', 'LAW-2', 'standing'],
      ['laws', 'LAW-3', 'standing'],
      ['laws', 'LAW-4', 'standing'],
    ])
    expect(rows[0]).toMatchObject({ filter: 'open', count: 0, cells: { severity: [{ text: 'costly' }] } })
  })

  describe('Waiting on you', () => {
    it('should make a question its row, with its options as what the owner types, the pick first', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            OPENED,
            {
              type: 'awaiting-owner',
              by: 'lead',
              work: 'w-1-laws',
              question: 'May it be published?',
              options: ['Publish it now.', 'Wait for the docs.'],
              says: ['yes', 'wait'],
              pick: 'yes: it is done',
              why: 'The gates pass.',
              holdsUp: 'the release',
            },
          ],
        },
      ])
      const [row] = of(rowsOf(), 'waiting')
      expect(row).toMatchObject({
        id: 'Q1',
        group: 'decide',
        filter: 'open',
        count: 1,
        state: { word: 'open', tone: 'open' },
        title: 'May it be published?',
        answerAs: 'Q1',
        options: [
          { say: 'yes', means: 'Publish it now.', pick: true },
          { say: 'wait', means: 'Wait for the docs.' },
        ],
        cells: {
          name: [{ text: 'Q1' }],
          holds: [{ text: 'the release' }],
          work: [{ ref: 'w-1-laws', label: 'w-1' }],
        },
      })
      expect(
        row?.blocks[0]?.[0]?.lines.map((line) => {
          return line.key
        })
      ).toEqual([[{ text: 'Why' }], [{ text: 'Holds up' }], [{ text: "Claude's pick" }]])
    })

    it('should put something only the owner can do under "Yours to do", and leave out words that do not match the options', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            { type: 'awaiting-owner', by: 'lead', question: 'Log in to npm.', options: ['Done'], kind: 'action' },
            { type: 'awaiting-owner', by: 'lead', question: 'Which?', options: ['One', 'Two'], says: ['one'] },
          ],
        },
      ])
      const [action, mismatched] = of(rowsOf(), 'waiting')
      expect(action).toMatchObject({ id: 'Q1', group: 'do' })
      expect(mismatched?.options).toEqual([{ means: 'One' }, { means: 'Two' }])
    })

    it('should show an answered question as answered, after what is open, with the answer', () => {
      const [asked] = writeEvents(main.path, [
        {
          at: T0,
          events: [
            { type: 'awaiting-owner', by: 'lead', question: 'Now?', options: ['yes', 'no'] },
            { type: 'awaiting-owner', by: 'lead', question: 'Still open?', options: ['yes', 'no'] },
          ],
        },
      ])
      writeEvents(main.path, [
        { at: T1, events: [{ type: 'settled', by: 'hook', event: asked!.id, how: 'answered', answer: 'yes' }] },
      ])
      const rows = of(rowsOf(), 'waiting')
      expect(
        rows.map((row) => {
          return [row.id, row.group, row.filter, row.state?.word]
        })
      ).toEqual([
        ['Q2', 'decide', 'open', 'open'],
        ['Q1', 'answered', 'done', 'answered'],
      ])
      expect(rows[1]?.count).toBeUndefined()
      expect(rows[1]?.newsAt).toBe(T1)
      expect(rows[1]?.blocks[0]?.[0]?.lines[0]).toEqual({
        key: [{ text: 'Answered' }],
        value: [{ text: 'yes' }, { time: T1 }],
      })
    })

    it('should make what is put off and a proposed law their rows', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            { type: 'deferred', by: 'lead', what: 'The docs', until: '2026-12-19' },
            {
              type: 'law-proposal',
              by: 'lead',
              change: 'repeal',
              law: 4,
              text: 'No more.',
              reason: 'It never held.',
            },
          ],
        },
      ])
      const [deferred, proposal] = of(rowsOf(), 'waiting')
      expect(deferred).toMatchObject({
        group: 'later',
        state: { word: 'put off', tone: 'idle' },
        title: 'The docs',
        cells: { holds: [{ text: 'until 2026-12-19' }] },
      })
      expect(deferred?.count).toBeUndefined()
      expect(proposal).toMatchObject({
        id: 'Q1',
        group: 'decide',
        count: 1,
        title: 'No more.',
        answerAs: 'Q1',
        options: [{ say: 'yes' }, { say: 'no' }],
      })
    })
  })

  describe('Now', () => {
    it('should show the questions that hold something up, or have no kind, and not one that holds nothing up', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            {
              type: 'awaiting-owner',
              by: 'lead',
              question: 'Holds up?',
              options: ['y'],
              kind: 'decision',
              holdsUp: 'x',
            },
            { type: 'awaiting-owner', by: 'lead', question: 'Waits?', options: ['y'], kind: 'decision' },
            { type: 'awaiting-owner', by: 'lead', question: 'Of the old shape?', options: ['y'] },
          ],
        },
      ])
      const now = of(rowsOf(), 'now')
      expect(
        now.map((row) => {
          return [row.id, row.group]
        })
      ).toEqual([
        ['Q1', 'you'],
        ['Q3', 'you'],
      ])
      expect(now[0]?.count).toBeUndefined()
      expect(now[0]?.cells).toEqual({ name: [{ text: 'Q1' }], who: [{ text: 'x' }] })
    })

    it('should make a piece its row, with its papers, agents, tasks, commits and events', () => {
      const [opened] = writeEvents(main.path, [
        {
          at: T0,
          events: [
            { ...OPENED, design: 'docs/design.md' } as NewWorkEvent,
            { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'builder' },
            { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a2', role: 'reviewer' },
            { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent: 'a2', did: 'It is fine.' },
          ],
        },
      ])
      const folder = workFolder(opened!.at, 'w-1-laws')
      fs.mkdirSync(path.join(main.path, folder), { recursive: true })
      fs.writeFileSync(
        path.join(main.path, folder, '1795109614310-plan.md'),
        '### Task 1: The list\n### Task 2: Text\n'
      )
      const [row] = of(
        rowsOf([{ subject: 'feat: the list', body: 'Work: w-1-laws\nTask: 1', files: ['a.ts'] }]),
        'now'
      )
      expect(row).toMatchObject({
        id: 'w-1-laws',
        was: ['w-1', '#1'],
        group: 'running',
        state: { word: 'running', tone: 'run' },
        filter: 'open',
        count: 1,
        title: 'Laws',
        atWork: ['a1'],
        cells: {
          name: [{ text: 'w-1' }],
          design: [{ file: 'docs/design.md', label: 'design' }],
          tasks: [{ text: '1 of 2' }],
        },
      })
      // The reviewer reported and nothing followed: that waits on Claude, and is said with the piece
      expect(labels(row!)).toEqual([
        ['', 'Waiting on Claude', 'Papers', 'Agents', ''],
        ['Tasks', 'Commits'],
        ['Events'],
      ])
      expect(
        row?.dialogs?.map((dialog) => {
          return dialog.id
        })
      ).toEqual([
        'paper:docs/design.md',
        `paper:${folder}/1795109614310-plan.md`,
        'papers',
        'report:a2',
        'agents',
        'files',
        'tasks',
        'commits',
        'events',
      ])
      const commits = row?.blocks[1]?.[1]
      expect(commits?.lines[0]?.value).toEqual([
        { commit: '0'.repeat(40) },
        { text: 'feat: the list' },
        { dim: 'task 1' },
      ])
      // The paper's name is shown without the time it begins with
      expect(row?.blocks[0]?.[2]?.lines[1]?.value[0]).toEqual({
        dialog: `paper:${folder}/1795109614310-plan.md`,
        label: 'plan.md',
      })
    })

    it('should group the pieces: what waits on Claude, what is open with nothing running, what is finished', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            OPENED,
            { type: 'work-opened', by: 'lead', work: 'w-2-reported', title: 'Reported' },
            { type: 'agent-joined', by: 'hook', work: 'w-2-reported', agent: 'a1', role: 'builder' },
            { type: 'agent-reported', by: 'hook', work: 'w-2-reported', agent: 'a1', did: 'done' },
            { type: 'work-opened', by: 'lead', work: 'w-3-over', title: 'Over' },
            { type: 'work-opened', by: 'lead', work: 'w-4-dropped', title: 'Dropped' },
          ],
        },
        {
          at: T1,
          events: [
            { type: 'work-closed', by: 'lead', work: 'w-3-over', outcome: 'done' },
            { type: 'work-closed', by: 'lead', work: 'w-4-dropped', outcome: 'given-up' },
          ],
        },
      ])
      expect(
        of(rowsOf(), 'now').map((row) => {
          return [row.id, row.group, row.state?.word, row.filter]
        })
      ).toEqual([
        ['w-2-reported', 'claude', 'reported', 'open'],
        ['w-1-laws', 'idle', 'open', 'open'],
        ['w-3-over', 'finished', 'done', 'done'],
        ['w-4-dropped', 'finished', 'given up', 'done'],
      ])
    })

    it('should make a line of the order a row, with the design and plan it names, unless it names a piece', () => {
      writeEvents(main.path, [
        {
          at: T0,
          events: [
            OPENED,
            {
              type: 'order-set',
              by: 'lead',
              list: [
                'w-1 first',
                'Then the page: docs/specs/page-design.md and docs/specs/page-plan.md',
                'The rest',
              ],
            },
          ],
        },
      ])
      const now = of(rowsOf(), 'now')
      expect(
        now.map((row) => {
          return [row.id, row.group]
        })
      ).toEqual([
        ['next-2', 'next'],
        ['next-3', 'next'],
        ['w-1-laws', 'idle'],
      ])
      expect(now[0]?.cells).toEqual({
        name: [{ text: '2' }],
        design: [{ file: 'docs/specs/page-design.md', label: 'design' }],
        plan: [{ file: 'docs/specs/page-plan.md', label: 'plan' }],
      })
      // The piece the order names says where it stands in it
      expect(now[2]?.blocks[0]?.[0]?.lines.at(-1)).toEqual({
        key: [{ text: 'In the order' }],
        value: [{ text: 'number 1' }],
      })
    })
  })

  it('should list the decisions of the open pieces and of no piece, newest first, not those of a closed piece', () => {
    writeEvents(main.path, [
      {
        at: T0,
        events: [
          OPENED,
          { type: 'work-opened', by: 'lead', work: 'w-2-over', title: 'Over' },
          { type: 'work-closed', by: 'lead', work: 'w-2-over', outcome: 'done' },
          { type: 'decision', by: 'lead', work: 'w-1-laws', what: 'One file', who: 'owner', why: 'One place' },
          { type: 'decision', by: 'lead', work: 'w-2-over', what: 'Gone', who: 'lead', why: 'x' },
        ],
      },
      { at: T1, events: [{ type: 'decision', by: 'lead', what: 'No piece', who: 'lead', why: 'y' }] },
    ])
    expect(
      of(rowsOf(), 'decisions').map((row) => {
        return [row.title, row.cells.by, row.cells.work]
      })
    ).toEqual([
      ['No piece', [{ text: "Claude's call" }], []],
      ['One file', [{ text: 'you' }], [{ ref: 'w-1-laws', label: 'w-1' }]],
    ])
  })

  it('should count what is open about a law on its row, and give a proposed new law a row of its own', () => {
    writeEvents(main.path, [
      {
        at: T0,
        events: [
          { type: 'law-doubted', by: 'lead', law: 2, missing: 'the check' },
          { type: 'law-broken', by: 'lead', law: 2, what: 'a', done: 'b' },
          { type: 'law-broken', by: 'lead', law: 2, what: 'c', done: 'd' },
          { type: 'law-proposal', by: 'lead', change: 'change', law: 2, text: 'Other words.', reason: 'why' },
          { type: 'law-proposal', by: 'lead', change: 'new', text: 'A new law.', reason: 'It came up.' },
        ],
      },
    ])
    const laws = of(rowsOf(), 'laws')
    const second = laws.find((row) => {
      return row.id === 'LAW-2'
    })
    expect(second).toMatchObject({
      count: 4,
      cells: { matters: [{ state: '1 doubt, 2 breaches, 1 proposal', tone: 'attn' }] },
      newsAt: T0,
    })
    expect(
      second?.blocks[0]?.map((section) => {
        return section.label
      })
    ).toEqual([undefined, 'Open matters'])
    expect(laws.at(-1)).toMatchObject({
      group: 'proposed',
      count: 1,
      title: 'A new law.',
      cells: { name: [{ ref: 'Q2' }], matters: [{ text: 'a new law' }] },
    })
  })

  it('should put every event on the timeline, newest first, what the hooks record of sessions and agents as noise', () => {
    writeEvents(main.path, [
      {
        at: T0,
        events: [
          { type: 'session-started', by: 'hook', how: 'startup' },
          OPENED,
          { type: 'agent-dispatched', by: 'hook', what: 'a search', role: 'research' },
        ],
      },
      { at: T1, events: [{ type: 'note', by: 'lead', work: 'w-1-laws', text: 'A **fact** with `code`.' }] },
    ])
    const timeline = of(rowsOf(), 'timeline')
    expect(
      timeline.map((row) => {
        return [row.group, row.cells.what, row.title]
      })
    ).toEqual([
      ['event', [{ text: 'note' }], 'A fact with code.'],
      ['noise', [{ text: 'agent dispatched' }], 'research: a search'],
      ['event', [{ text: 'opened' }], 'Laws'],
      ['noise', [{ text: 'session started' }], 'session started (startup)'],
    ])
    // A text with Markdown keeps it for the opened row
    expect(timeline[0]?.full).toEqual({ md: 'A **fact** with `code`.' })
    expect(timeline[0]?.cells.work).toEqual([{ ref: 'w-1-laws', label: 'w-1' }])
  })
})
