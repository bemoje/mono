import type { GateStart } from '../../src/database/gateRunsTable'
import type { NewEvent } from '../../src/events/writtenEvent'
import type { WaitHow } from '../../src/waits/waitForEvent'
import { DatabaseSync } from 'node:sqlite'
import { DATABASE_FILE } from '../../src/database/database'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gateLogName } from '../../src/gates/gateLogs'
import { it } from 'vitest'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { newEvent } from '../helpers/fixtures'
import path from 'node:path'
import { readEvents } from '../../src/database/eventsTable'
import { readLastingWaits } from '../../src/database/waitsTable'
import { saveAgentStep } from '../../src/database/liveTable'
import { saveGateEnd } from '../../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { waitForEvent } from '../../src/waits/waitForEvent'
import { waitTargetNamed } from '../../src/waits/waitTargets'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'
import { WRITTEN_AT } from '../helpers/fixtures'

const NOW = Date.parse(WRITTEN_AT) + minutesToMs(1)
const ALIVE_PID = 100
const DEAD_PID = 11

const repo = useTempRepo()

const isoAt = (ms: number) => {
  return new Date(ms).toISOString()
}

const isAlive = (pid: number) => {
  return pid !== DEAD_PID
}

/** Waits by a clock of its own, which only a pause moves; `meanwhile` is what happens during each pause, in turn. */
function waitFor(what: string, name: string, meanwhile: (() => void)[] = [], how: Partial<WaitHow> = {}) {
  let now = NOW
  const pause = vi.fn(async (ms: number) => {
    now += ms
    meanwhile.shift()?.()
  })
  const warn = vi.fn()
  const end = waitForEvent(waitTargetNamed({ what, name }, readEvents(repo.path)), {
    mainCheckout: repo.path,
    checkout: repo.path,
    limit: '10m',
    limitMs: minutesToMs(10),
    now: () => {
      return now
    },
    pause,
    isAlive,
    warn,
    ...how,
  })
  return Object.assign(end, { pause, warn })
}

const write = (...events: NewEvent[]) => {
  return writeEvents(repo.path, WRITTEN_AT, ...events)
}

const openWork = () => {
  write(newEvent('work-opened', { work: 'w-1-x', title: 'x' }))
}

const ask = () => {
  const [question] = write(newEvent('awaiting-owner', { question: 'Build it?', options: ['a', 'b'], pick: 'a' }))
  // there is one: one event was written
  return question!
}

const settle = (event: string, how: 'answered' | 'dropped') => {
  write(newEvent('settled', { event, how, ...(how === 'answered' ? { answer: 'a' } : {}) }))
}

const join = (agent: string, role = 'builder', work: string | undefined = 'w-1-x') => {
  write(newEvent('agent-joined', { by: 'hook', agent, role, ...(work ? { work } : {}) }))
}

const report = (agent: string) => {
  write(newEvent('agent-reported', { by: 'hook', work: 'w-1-x', agent, did: 'done' }))
}

const startGate = (fields: Partial<GateStart> = {}) => {
  const checkout = worktreePathOf(repo.path, 'w-1-x')
  const start = { gate: 'precommit' as const, checkout, pid: ALIVE_PID, startedAt: isoAt(NOW - minutesToMs(8)) }
  return saveGateStartAndPrune(repo.path, { ...start, ...fields }, isAlive)
}

const endGate = (seq: number, end: { exitCode?: number; tree?: string; endedAt?: string } = {}) => {
  saveGateEnd(repo.path, seq, { endedAt: isoAt(NOW), ...end })
}

describe(waitForEvent.name, () => {
  it('should return at once for a gate when none runs in the worktree, saying how the last one ended', async () => {
    openWork()
    const none = waitFor('gate', 'w-1-x')
    expect(await none).toEqual({ exitCode: 0, say: 'no gate runs in w-1-x, and no run of one is recorded' })
    endGate(startGate(), { exitCode: 0 })
    const passed = waitFor('gate', 'w-1-x')
    expect(await passed).toEqual({ exitCode: 0, say: 'yarn precommit passed in w-1-x, 0 s ago' })
    expect([...none.pause.mock.calls, ...passed.pause.mock.calls]).toEqual([])
  })

  it('should say the tree the last run ended on and how long ago it ended', async () => {
    openWork()
    const tree = '0123456789'.repeat(4)
    endGate(startGate(), { exitCode: 0, tree, endedAt: isoAt(NOW - minutesToMs(5)) })
    expect((await waitFor('gate', 'w-1-x')).say).toBe('yarn precommit passed in w-1-x on tree 0123456, 5 min ago')
    endGate(startGate(), { exitCode: 0, tree, endedAt: isoAt(NOW - 30_000) })
    expect((await waitFor('gate', 'w-1-x')).say).toBe('yarn precommit passed in w-1-x on tree 0123456, 30 s ago')
  })

  it('should return once the gate that runs ends, naming its log when it failed', async () => {
    openWork()
    const startedAt = isoAt(NOW - minutesToMs(1))
    const seq = startGate({ startedAt })
    const log = gateLogName({ gate: 'precommit', startedAt })
    writeFileIn(repo.path, log, 'said\n')
    const wait = waitFor('gate', 'w-1-x', [
      () => {},
      () => {
        endGate(seq, { exitCode: 1 })
      },
    ])
    expect(await wait).toEqual({
      exitCode: 0,
      say: `yarn precommit failed in w-1-x with exit code 1, 1 s ago; its log: ${log}`,
    })
    expect(wait.pause.mock.calls).toEqual([[500], [500]])
  })

  it('should say that a gate was stopped, or that how it ended is no longer recorded', async () => {
    openWork()
    startGate({ pid: DEAD_PID })
    expect((await waitFor('gate', 'w-1-x')).say).toBe('yarn precommit was stopped in w-1-x, started 8 min ago')
    endGate(startGate())
    expect((await waitFor('gate', 'w-1-x')).say).toBe('yarn precommit was stopped in w-1-x, 0 s ago')
    const seq = startGate()
    const gone = waitFor('gate', 'w-1-x', [
      () => {
        endGate(seq, { exitCode: 0 })
        // The worktree is not there, so a start elsewhere keeps no run of it
        startGate({ checkout: repo.path })
      },
    ])
    expect(await gone).toEqual({
      exitCode: 0,
      say: 'the gate that ran in w-1-x has ended, and how is no longer recorded',
    })
  })

  it('should return at once for an agent when none of the work runs, saying who reported', async () => {
    openWork()
    expect((await waitFor('agent', 'w-1-x')).say).toBe('no agent of w-1-x runs: none reported')
    join('a1')
    report('a1')
    const wait = waitFor('agent', 'w-1-x')
    expect(await wait).toEqual({ exitCode: 0, say: 'no agent of w-1-x runs: builder a1 reported' })
    expect(wait.pause).not.toHaveBeenCalled()
    write(newEvent('agent-joined', { by: 'hook', work: 'w-1-x', agent: 'a2', role: 'tester', session: 's1' }))
    writeEvents(repo.path, isoAt(NOW), newEvent('session-started', { by: 'hook', how: 'resume', session: 's1' }))
    expect((await waitFor('agent', 'w-1-x')).say).toBe(
      'no agent of w-1-x runs: builder a1 reported, tester a2 ended without a report'
    )
  })

  it('should return once the last running agent of the work reports, not waiting for one that waits for the same', async () => {
    openWork()
    const waitsOn = (agent: string, what: string) => {
      const waitsFor = { what, name: 'w-1' }
      saveAgentStep(repo.path, agent, { isStart: true, call: 'c1', at: isoAt(NOW), what: 'Bash: wait', waitsFor })
    }
    join('a1')
    join('a2')
    join('a3', 'reviewer')
    waitsOn('a2', 'gate')
    waitsOn('a3', 'agent')
    const wait = waitFor('agent', 'w-1-x', [
      () => {
        report('a1')
      },
      () => {
        report('a2')
      },
    ])
    expect(await wait).toEqual({
      exitCode: 0,
      say: 'no agent of w-1-x runs: builder a1 reported, builder a2 reported',
    })
    expect(wait.pause).toHaveBeenCalledTimes(2)
  })

  it('should look for dev at the gates of the main checkout and at the agents of no work', async () => {
    openWork()
    const inMain = startGate({ checkout: repo.path })
    startGate()
    join('a1')
    join('l1', 'look', '')
    const short = { limit: '1s', limitMs: 1000 }
    expect((await waitFor('gate', 'dev', [], short)).say).toBe(
      `still waiting after 1s: yarn precommit runs in dev since ${isoAt(NOW - minutesToMs(8))}`
    )
    endGate(inMain, { exitCode: 0 })
    expect(await waitFor('gate', 'dev')).toEqual({ exitCode: 0, say: 'yarn precommit passed in dev, 0 s ago' })
    expect((await waitFor('agent', 'dev', [], short)).say).toBe(
      'still waiting after 1s: of the lookups, still running: look l1'
    )
    write(newEvent('agent-reported', { by: 'hook', agent: 'l1', did: 'found' }))
    expect(await waitFor('agent', 'dev')).toEqual({ exitCode: 0, say: 'no lookup runs: look l1 reported' })
  })

  it('should return at once for an answered question with its answer, and later once it is answered', async () => {
    const question = ask()
    const later = waitFor('answer', 'q1', [
      () => {
        settle(question.id, 'answered')
      },
    ])
    expect(await later).toEqual({ exitCode: 0, say: 'Q1 is answered: a' })
    expect(later.pause).toHaveBeenCalledOnce()
    const atOnce = waitFor('answer', 'Q1')
    expect(await atOnce).toEqual({ exitCode: 0, say: 'Q1 is answered: a' })
    expect(atOnce.pause).not.toHaveBeenCalled()
  })

  it('should exit 1 for a question that was dropped', async () => {
    const question = ask()
    const wait = waitFor('answer', 'Q1', [
      () => {
        settle(question.id, 'dropped')
      },
    ])
    expect(await wait).toEqual({ exitCode: 1, say: 'Q1 was withdrawn' })
  })

  it('should return at once for a landed work, and later once it lands', async () => {
    openWork()
    const later = waitFor('landed', 'w-1-x', [
      () => {
        write(newEvent('work-landed', { work: 'w-1-x', head: 'abc' }))
      },
    ])
    expect(await later).toEqual({ exitCode: 0, say: 'w-1-x landed: it is on dev' })
    expect(later.pause).toHaveBeenCalledOnce()
    const atOnce = waitFor('landed', 'w-1-x')
    expect(await atOnce).toEqual({ exitCode: 0, say: 'w-1-x landed: it is on dev' })
    expect(atOnce.pause).not.toHaveBeenCalled()
    write(newEvent('work-opened', { work: 'w-2-y', title: 'y' }))
    write(newEvent('work-closed', { work: 'w-2-y', outcome: 'done' }))
    expect((await waitFor('landed', 'w-2-y')).exitCode).toBe(0)
  })

  it('should exit 1 for the landing of a work that was given up', async () => {
    openWork()
    const wait = waitFor('landed', 'w-1-x', [
      () => {
        write(newEvent('work-closed', { work: 'w-1-x', outcome: 'given-up' }))
      },
    ])
    expect(await wait).toEqual({ exitCode: 1, say: 'w-1-x was given up' })
  })

  it.each([
    ['gate', 'w-1-x', `yarn precommit runs in w-1-x since ${isoAt(NOW - minutesToMs(8))}`],
    ['agent', 'w-1-x', 'of w-1-x, still running: builder a1'],
    ['answer', 'Q1', 'Q1 is not answered'],
    ['landed', 'w-1-x', 'w-1-x has not landed'],
  ])('should exit 3 past the limit, saying what it still waits for: %s', async (what, name, stillFor) => {
    openWork()
    ask()
    join('a1')
    startGate()
    const wait = waitFor(what, name, [], { limit: '1.2s', limitMs: 1200 })
    expect(await wait).toEqual({ exitCode: 3, say: `still waiting after 1.2s: ${stillFor}` })
    expect(wait.pause.mock.calls).toEqual([[500], [500], [200]])
  })

  it('should record the wait only while it lasts', async () => {
    const question = ask()
    const lasting = (alive = isAlive) => {
      return readLastingWaits(repo.path, { now: NOW, isAlive: alive })
    }
    const seen: unknown[] = []
    await waitFor('answer', 'Q1', [
      () => {
        seen.push(
          lasting(() => {
            return true
          }),
          lasting(() => {
            return false
          })
        )
        settle(question.id, 'answered')
      },
    ])
    const recorded = {
      target: 'answer Q1',
      checkout: repo.path,
      pid: process.pid,
      startedAt: isoAt(NOW),
      untilAt: isoAt(NOW + minutesToMs(10)),
    }
    expect(seen).toEqual([[expect.objectContaining(recorded)], []])
    expect(lasting()).toEqual([])
  })

  it('should end as it saw when its record cannot be removed', async () => {
    const question = ask()
    const wait = waitFor('answer', 'Q1', [
      () => {
        const db = new DatabaseSync(path.join(repo.path, DATABASE_FILE))
        db.exec("CREATE TRIGGER keep BEFORE DELETE ON waits BEGIN SELECT RAISE(ABORT, 'kept'); END")
        db.close()
        settle(question.id, 'answered')
      },
    ])
    expect(await wait).toEqual({ exitCode: 0, say: 'Q1 is answered: a' })
    expect(wait.warn).toHaveBeenCalledExactlyOnceWith('The record of the wait is not removed: kept')
  })
})
