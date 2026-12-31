import type { RunGit } from '../../src/git/runGit'
import { afterEach } from 'vitest'
import { agentsOfWaits } from '../../src/status/agentsOfWaits'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gatherStatus } from '../../src/status/gatherStatus'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { newEvent } from '../helpers/fixtures'
import { onAgentToolCall } from '../../src/hooks/agentToolCall'
import { saveWaitAndPrune } from '../../src/database/waitsTable'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeEvents } from '../helpers/tempRepo'
import { WRITTEN_AT } from '../helpers/fixtures'

const repo = useTempRepo()

const worktree = () => {
  return worktreePathOf(repo.path, 'w-1-x')
}

// Says that every directory asked of is in the worktree of the work
const git: RunGit = (args, cwd) => {
  return args[0] === 'rev-parse' ? `${worktree()}\n${repo.path}/.git\n` : gitSaying()(args, cwd)
}

const isAlive = () => {
  return true
}

const isoNow = () => {
  return new Date().toISOString()
}

const pass = (ms: number) => {
  vi.advanceTimersByTime(ms)
}

const hook = (agent: string, event: 'PreToolUse' | 'PostToolUse', call: string, command: string) => {
  const input = { cwd: repo.path, agent_id: agent, hook_event_name: event, tool_name: 'Bash', tool_use_id: call }
  onAgentToolCall({ ...input, tool_input: { command: `cd "${worktree()}" && ${command}` } }, repo.path, git)
}

const runs = (agent: string, call: string, command: string) => {
  hook(agent, 'PreToolUse', call, command)
}

const startWait = (target: string) => {
  const untilAt = new Date(Date.now() + minutesToMs(9)).toISOString()
  const start = { target, checkout: worktree(), pid: 1, startedAt: isoNow(), untilAt }
  saveWaitAndPrune(repo.path, start, { now: Date.now(), isAlive })
}

const shownSteps = () => {
  const { works } = gatherStatus(repo.path, { run: git, laws: [], isAlive })
  return Object.fromEntries(
    (works[0]?.agents ?? []).map((agent) => {
      return [agent.id, agent.step]
    })
  )
}

const shownWaits = () => {
  return Object.entries(shownSteps()).flatMap(([agent, step]) => {
    return step?.wait ? [`${agent}: ${step.wait}`] : []
  })
}

describe(agentsOfWaits.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.parse(WRITTEN_AT) })
    fs.mkdirSync(worktree(), { recursive: true })
    const joined = ['a1', 'a2', 'a3'].map((agent) => {
      return newEvent('agent-joined', { work: 'w-1-x', agent, role: 'builder' })
    })
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('work-opened', { work: 'w-1-x', title: 'x' }),
      newEvent('awaiting-owner', { question: 'Build it?', options: ['a', 'b'], pick: 'a' }),
      ...joined
    )
    runs('a2', 'c2', 'ls')
    runs('a3', 'c3', 'ls')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should give a wait only to the agent that runs it, not to each of its worktree', () => {
    runs('a1', 'c1', 'yarn work wait answer Q1')
    pass(1000)
    startWait('answer Q1')
    expect(shownWaits()).toEqual(['a1: answer Q1'])
  })

  it.each([
    ['PreToolUse', 'PostToolUse'],
    ['PostToolUse', 'PreToolUse'],
  ] as const)(
    'should keep a wait in the background with its agent, the hooks run as %s then %s',
    (first, then) => {
      hook('a1', first, 'c1', 'yarn work wait gate w-1')
      hook('a1', then, 'c1', 'yarn work wait gate w-1')
      pass(2000)
      startWait('gate w-1-x')
      runs('a1', 'c4', 'ls')
      expect(shownWaits()).toEqual(['a1: gate w-1-x'])
    }
  )

  it('should give a wait of the lead or of a shell of the owner to no agent', () => {
    startWait('answer Q1')
    expect(shownWaits()).toEqual([])
    // Long after a command of an agent that waited for the same is over
    runs('a1', 'c1', 'yarn work wait gate w-1')
    hook('a1', 'PostToolUse', 'c1', 'yarn work wait gate w-1')
    pass(minutesToMs(2))
    startWait('gate w-1-x')
    expect(shownWaits()).toEqual([])
  })

  it('should give each of agents that start the same wait together one of them', () => {
    runs('a1', 'c1', 'yarn work wait answer Q1')
    pass(1000)
    runs('a2', 'c4', 'yarn work wait answer Q1')
    startWait('answer Q1')
    startWait('answer Q1')
    expect(shownWaits()).toEqual(['a1: answer Q1', 'a2: answer Q1'])
  })

  it('should show each further wait of one command while it runs', () => {
    runs('a1', 'c1', 'yarn work wait agent w-1; yarn work wait answer Q1')
    pass(minutesToMs(3))
    startWait('answer Q1')
    expect(shownWaits()).toEqual(['a1: answer Q1'])
  })

  it('should make the step yellow at once of the agent whose wait is for what has happened, and no other', () => {
    runs('a1', 'c1', 'yarn work wait landed w-1')
    writeEvents(repo.path, isoNow(), newEvent('work-landed', { work: 'w-1-x', head: 'abc' }))
    const dots = Object.entries(shownSteps()).map(([agent, step]) => {
      return [agent, step?.dot]
    })
    expect(dots).toEqual([
      ['a1', 'yellow'],
      ['a2', undefined],
      ['a3', undefined],
    ])
  })
})
