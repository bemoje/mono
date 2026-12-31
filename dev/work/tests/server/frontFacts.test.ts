import type { ReadGit } from '../../src/git/readGit'
import { PAGE_NOW } from '../helpers/pageSeed'
import { PAGE_OPENED_AT } from '../helpers/pageSeed'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { frontFacts } from '../../src/server/frontFacts'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { openSeededWork } from '../helpers/pageSeed'
import { pageHow } from '../helpers/pageSeed'
import { saveAgentStep } from '../../src/database/liveTable'
import { saveRunningGate } from '../helpers/pageSeed'
import { saveWaitAndPrune } from '../../src/database/waitsTable'
import { useTempRepo } from '../helpers/tempRepo'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()

// Of git, only what is not pushed is told
const readGit: ReadGit = async (args, cwd) => {
  if (args[0] === 'rev-parse') {
    return 'abc\n'
  }
  return args.includes('--format=%H%x1f%s') ? 'abc\u001fnot pushed yet\n' : gitSaying()(args, cwd)
}

const at = (time: string) => {
  return `2026-12-13T${time}:00.000Z`
}

const step = (agent: string, time: string, waitsFor?: { what: string; name: string }) => {
  const change = { isStart: true, call: agent, what: `Bash: of ${agent}`, at: at(time) }
  saveAgentStep(repo.path, agent, { ...change, ...(waitsFor ? { waitsFor } : {}) })
}

describe(frontFacts.name, () => {
  it('should give the four parts of the page for given events', async () => {
    openSeededWork(repo.path, 'w-1-front', '1: Build (build, sonnet)')
    writeEvents(
      repo.path,
      PAGE_OPENED_AT,
      newEvent('agent-joined', { work: 'w-1-front', agent: 'a1', role: 'subtask-1' }),
      newEvent('awaiting-owner', {
        work: 'w-1-front',
        question: 'Build it?',
        options: ['Not yet', 'Now'],
        says: ['no', 'yes'],
        pick: 'yes',
      }),
      newEvent('queued', { queued: 'b-3-docs', title: 'Docs', start: '/work docs' }),
      newEvent('note', { text: 'A note of no work' }),
      newEvent('note', { work: 'w-1-front', text: 'A note of the work' }),
      newEvent('decision', { what: 'Ship', who: 'owner', why: 'Ready' }),
      newEvent('deferred', { what: 'Dark mode', until: 'the release' }),
      newEvent('law-doubted', { law: 1, missing: 'No check' })
    )
    step('a1', '11:59')

    const front = await frontFacts(repo.path, pageHow(readGit))

    // Waiting for you
    expect(front.questions).toMatchObject([
      { name: 'Q1', work: { name: 'w-1' }, options: [{ say: 'yes', isPick: true }, { say: 'no' }] },
    ])
    // Work items
    expect(front.works).toMatchObject([
      { name: 'w-1', group: 'running', waitsOn: ['Q1'], agentCount: 1, isAt: { at: 'subtask', n: 1, of: 1 } },
      { name: 'b-3', group: 'next', isAt: { at: 'queue', start: '/work docs' } },
    ])
    // Agents
    expect(front.agents).toMatchObject([
      {
        id: 'a1',
        model: 'sonnet',
        work: { name: 'w-1', address: 'w-1/subtask-1' },
        doing: { text: 'Build' },
        step: { what: 'Bash: of a1', dot: 'blue' },
      },
    ])
    // Other things
    expect(front).toMatchObject({
      notPushed: { isKnown: true, count: 1, commits: [{ sha: 'abc', subject: 'not pushed yet' }] },
      gates: [],
      leftOpen: [{ kind: 'deferred', note: 'the release', text: { text: 'Dark mode' } }],
      said: { notes: 1, decisions: 1 },
      laws: [{ kind: 'doubt', law: { name: 'LAW-1' } }],
    })
    expect(front.madeAt).toBe(new Date(PAGE_NOW).toISOString())
  })

  it("should give a gate and a wait to the right agent, and a landing's gate to its work", async () => {
    openSeededWork(repo.path, 'w-1-front', '1: Build (build, sonnet)')
    openSeededWork(repo.path, 'w-2-landing', '1: Build (build, sonnet)')
    const joined = ['a1', 'a2'].map((agent) => {
      return newEvent('agent-joined', { work: 'w-1-front', agent, role: 'subtask-1' })
    })
    writeEvents(repo.path, at('11:40'), joined[0]!)
    writeEvents(repo.path, at('11:45'), joined[1]!)
    // a1 began its step last before the gate started, a2 after it, and a2 waits for the gate of the other work
    step('a1', '11:50')
    step('a2', '11:55', { what: 'gate', name: 'w-2' })
    const own = saveRunningGate(repo.path, at('11:52'), 'w-1-front')
    const landing = saveRunningGate(repo.path, at('11:53'), 'w-2-landing')
    const ofDev = saveRunningGate(repo.path, at('11:54'))
    const wait = {
      target: 'gate w-2-landing',
      checkout: worktreePathOf(repo.path, 'w-1-front'),
      pid: 1,
      startedAt: at('11:55'),
      untilAt: at('12:30'),
    }
    saveWaitAndPrune(repo.path, wait, {
      now: PAGE_NOW,
      isAlive: () => {
        return true
      },
    })

    const { agents, works, gates } = await frontFacts(repo.path, pageHow(readGit))

    const byId = Object.fromEntries(
      agents.map((agent) => {
        return [agent.id, agent]
      })
    )
    expect(byId.a1?.gate?.run).toBe(own)
    expect(byId.a2?.gate).toBeUndefined()
    expect(byId.a2?.wait).toEqual({ on: 'gate w-2', since: at('11:55') })
    const gateOfRow = Object.fromEntries(
      works.map((row) => {
        return [row.name, row.gate?.run]
      })
    )
    // The gate of w-1 is shown with its agent, so its row has none
    expect(gateOfRow).toEqual({ 'w-1': undefined, 'w-2': landing })
    expect(gates).toMatchObject([{ run: ofDev, outcome: 'running' }])
  })
})
