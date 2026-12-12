import { agentsOf } from '../status/statusGather'
import { agentsWithNoWorkOf } from '../status/statusGather'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gatherStatus } from '../status/statusGather'
import { gatheredFacts } from './helpers/gatheredFacts'
import { it } from 'vitest'
import path from 'node:path'
import { useTempDir } from './helpers/useTempDir'
import { workEvent } from './helpers/workEvent'
import { workFolder } from '../pieces/workNames'
import { writeEvents } from './helpers/gatheredFacts'

const T0 = '2026-12-12T10:00:00.000Z'
const T1 = '2026-12-12T10:10:00.000Z'
const T2 = '2026-12-12T10:20:00.000Z'
const NOW = '2026-12-12T12:00:00.000Z'

const joined = (n: number, agent: string, at = T0) => {
  return workEvent(n, at, {
    type: 'agent-joined',
    by: 'hook',
    work: 'w-1-laws',
    agent,
    role: 'builder',
    what: 'build it',
  })
}
const reported = (n: number, agent: string, at = T1) => {
  return workEvent(n, at, { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent, did: 'built it' })
}

describe(agentsOf.name, () => {
  it('should give each agent that joined the piece, reported when a report of it came', () => {
    const events = [joined(1, 'a1'), joined(2, 'a2'), reported(3, 'a1')]
    expect(agentsOf(events, 'w-1-laws')).toEqual([
      {
        id: 'a1',
        role: 'builder',
        what: 'build it',
        reported: true,
        joinedAt: T0,
        reportedAt: T1,
        did: 'built it',
      },
      { id: 'a2', role: 'builder', what: 'build it', reported: false, joinedAt: T0 },
    ])
    expect(agentsOf(events, 'w-2-other')).toEqual([])
  })

  it('should take a report that came before the joining: a foreground agent joins after it stopped', () => {
    expect(agentsOf([reported(1, 'a1', T0), joined(2, 'a1', T1)], 'w-1-laws')[0]?.reported).toBe(true)
  })

  it('should take the last report of an agent that reported at every stop', () => {
    const events = [joined(1, 'a1'), reported(2, 'a1', T1), reported(3, 'a1', T2)]
    expect(agentsOf(events, 'w-1-laws')[0]?.reportedAt).toBe(T2)
  })

  it('should say an agent is at work again when it shows a sign of life well after its report', () => {
    const events = [joined(1, 'a1'), reported(2, 'a1', T1)]
    const liveAt = (at: string) => {
      return () => {
        return at
      }
    }
    expect(agentsOf(events, 'w-1-laws', liveAt(T2))[0]?.reported).toBe(false)
    // The last tool call's hook lands just after the report: no new work
    expect(agentsOf(events, 'w-1-laws', liveAt('2026-12-12T10:11:00.000Z'))[0]?.reported).toBe(true)
  })
})

describe(agentsWithNoWorkOf.name, () => {
  const dispatched = (n: number, at: string, kind?: string) => {
    return workEvent(n, at, {
      type: 'agent-dispatched',
      by: 'hook',
      what: `search ${n}`,
      ...(kind ? { kind } : {}),
    })
  }
  const stopped = (n: number, at: string, agent: string, kind?: string) => {
    return workEvent(n, at, { type: 'agent-reported', by: 'hook', agent, did: 'done', ...(kind ? { kind } : {}) })
  }
  const ids = (events: Parameters<typeof agentsWithNoWorkOf>[0]) => {
    return agentsWithNoWorkOf(events, Date.parse(NOW)).map((event) => {
      return event.id
    })
  }

  it('should list a dispatch that no report answered, and none of a piece', () => {
    const ofPiece = workEvent(9, T0, { type: 'agent-dispatched', by: 'hook', work: 'w-1-laws', what: 'build' })
    expect(ids([dispatched(1, T0), ofPiece])).toEqual(['e1'])
  })

  it('should take a report as the answer to the oldest dispatch before it, each agent once', () => {
    const events = [dispatched(1, T0), dispatched(2, T1), stopped(3, T2, 'a1'), stopped(4, T2, 'a1')]
    expect(ids(events)).toEqual(['e2'])
    expect(ids([...events, stopped(5, T2, 'a2')])).toEqual([])
  })

  it('should not take a report for a dispatch after it, or for one of another kind of agent', () => {
    expect(ids([stopped(1, T0, 'a1'), dispatched(2, T1)])).toEqual(['e2'])
    expect(ids([dispatched(1, T0, 'Explore'), stopped(2, T1, 'a1', 'Plan')])).toEqual(['e1'])
    expect(ids([dispatched(1, T0, 'Explore'), stopped(2, T1, 'a1', 'Explore')])).toEqual([])
  })

  it('should leave out a dispatch older than a day, and a report of a piece', () => {
    expect(ids([dispatched(1, '2026-12-11T11:00:00.000Z')])).toEqual([])
    expect(ids([dispatched(1, T0), reported(2, 'a1')])).toEqual(['e1'])
  })
})

describe(gatherStatus.name, () => {
  const main = useTempDir()

  it('should gather a piece with its papers, its commits, the tasks of its plan and its agents', () => {
    const [opened] = writeEvents(main.path, [
      { at: T0, events: [{ type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' }] },
      {
        at: T1,
        events: [
          { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'builder' },
          { type: 'note', by: 'lead', text: 'of no piece' },
        ],
      },
    ])
    const folder = workFolder(opened!.at, 'w-1-laws')
    fs.mkdirSync(path.join(main.path, folder), { recursive: true })
    fs.writeFileSync(path.join(main.path, folder, '2-plan.md'), '### Task 1: The list\n\n### Task 2: The text\n')
    fs.writeFileSync(path.join(main.path, folder, '1-notes.md'), 'As the ninth law says. LAW-1 holds.')
    fs.writeFileSync(path.join(main.path, folder, '0-binary.bin'), Buffer.from([1, 0, 2]))

    const facts = gatheredFacts(main.path, NOW, [
      { subject: 'feat: the text', body: 'Work: w-1-laws', files: ['b.ts'], at: '2026-12-12T11:30:00+01:00' },
      { subject: 'feat: the list', body: 'Work: w-1-laws\nTask: 1', files: ['a.ts', 'b.ts'] },
      { subject: 'merge', body: 'Work: w-1-laws\nTask: none', files: ['z.ts'], parents: 2 },
      { subject: 'of another piece', body: 'Work: w-9-other', files: ['c.ts'] },
    ])

    expect(facts).toMatchObject({ madeAt: NOW, repo: 'o/r', root: path.resolve(main.path).replaceAll('\\', '/') })
    expect(facts.events).toHaveLength(3)
    expect(facts.pieces).toHaveLength(1)
    const piece = facts.pieces[0]!
    expect(piece.piece).toMatchObject({ handle: 'w-1-laws', number: 1, title: 'Laws', folder })
    expect(
      piece.papers.map((paper) => {
        return [paper.name, paper.text === undefined]
      })
    ).toEqual([
      ['2-plan.md', false],
      ['1-notes.md', false],
      ['0-binary.bin', true],
    ])
    expect(
      piece.commits.map((commit) => {
        return commit.subject
      })
    ).toEqual(['feat: the text', 'feat: the list', 'merge'])
    expect(
      piece.tasks.map((task) => {
        return [task.n, task.state]
      })
    ).toEqual([
      [1, 'done'],
      [2, 'now'],
    ])
    expect(
      piece.commitsWithNoTask.map((commit) => {
        return commit.subject
      })
    ).toEqual(['feat: the text'])
    expect(piece.files).toEqual(['a.ts', 'b.ts'])
    expect(piece.agents).toMatchObject([{ id: 'a1', reported: false }])
    // The newest of its events and its commits: the commit of 10:30 UTC
    expect(piece.newsAt).toBe('2026-12-12T10:30:00.000Z')
  })

  it('should take the plan and the design a piece names, wherever they are, and ask no task of a piece with no plan', () => {
    fs.mkdirSync(path.join(main.path, 'docs'))
    fs.writeFileSync(path.join(main.path, 'docs/the-plan.md'), '### Task 4: Only this\n')
    writeEvents(main.path, [
      {
        at: T0,
        events: [
          {
            type: 'work-opened',
            by: 'lead',
            work: 'w-1-laws',
            title: 'Laws',
            plan: 'docs/the-plan.md',
            design: 'docs/gone.md',
          },
          { type: 'work-opened', by: 'lead', work: 'w-2-bare', title: 'Bare' },
        ],
      },
    ])
    const facts = gatheredFacts(main.path, NOW, [{ subject: 'bare', body: 'Work: w-2-bare', files: ['a.ts'] }])
    const [laws, bare] = facts.pieces
    expect(laws?.papers).toEqual([
      { name: 'gone.md', path: 'docs/gone.md' },
      { name: 'the-plan.md', path: 'docs/the-plan.md', text: '### Task 4: Only this\n' },
    ])
    expect(laws?.tasks).toMatchObject([{ n: 4, state: 'todo' }])
    expect(bare?.tasks).toEqual([])
    expect(bare?.commitsWithNoTask).toEqual([])
    expect(laws?.newsAt).toBe(T0)
  })

  it('should name a citation of a law that does not stand in the papers of an open piece, not of a closed one', () => {
    const cite = ['LAW', 99].join('-')
    const written = writeEvents(main.path, [
      {
        at: T0,
        events: [
          { type: 'work-opened', by: 'lead', work: 'w-1-open', title: 'Open' },
          { type: 'work-opened', by: 'lead', work: 'w-2-closed', title: 'Closed' },
          { type: 'work-closed', by: 'lead', work: 'w-2-closed', outcome: 'done' },
        ],
      },
    ])
    for (const handle of ['w-1-open', 'w-2-closed']) {
      const folder = path.join(main.path, workFolder(written[0]!.at, handle))
      fs.mkdirSync(folder, { recursive: true })
      fs.writeFileSync(path.join(folder, 'notes.md'), `Done as ${cite} asks.`)
    }
    const facts = gatheredFacts(main.path, NOW)
    expect(facts.staleCitations).toEqual([
      `${workFolder(written[0]!.at, 'w-1-open')}/notes.md:1: ${cite} does not exist`,
    ])
  })

  it('should gather nothing of a checkout with no events, where git says nothing', () => {
    const failing = () => {
      throw new Error('not a git repository')
    }
    const facts = gatherStatus(main.path, { run: failing, laws: [], now: new Date(NOW) })
    expect(facts).toEqual({
      madeAt: NOW,
      root: path.resolve(main.path).replaceAll('\\', '/'),
      laws: [],
      events: [],
      pieces: [],
      agentsWithNoWork: [],
      staleCitations: [],
    })
  })

  it('should still gather the pieces when git fails: with no commits', () => {
    writeEvents(main.path, [
      { at: T0, events: [{ type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' }] },
    ])
    const failing = () => {
      throw new Error('git is not here')
    }
    const facts = gatherStatus(main.path, { run: failing, laws: [], now: new Date(NOW) })
    expect(facts.pieces[0]).toMatchObject({ commits: [], files: [], newsAt: T0 })
    expect(facts.repo).toBeUndefined()
  })
})
