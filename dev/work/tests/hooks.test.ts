import type { NewEvent } from '../src/events/writtenEvent'
import { afterEach } from 'vitest'
import { agentStateAt } from '../src/agents/agentStatus'
import { gatherStatus } from '../src/status/gatherStatus'
import path from 'node:path'
import { onAgentDispatched } from '../src/hooks/agentHooks'
import { onAgentJoined } from '../src/hooks/agentHooks'
import { onAgentReported } from '../src/hooks/agentHooks'
import { onAgentStarted } from '../src/hooks/agentHooks'
import { onAgentToolCall } from '../src/hooks/agentToolCall'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import { isSamePath } from '../src/isSamePath'
import { it } from 'vitest'
import { LAW_BOOK } from './helpers/fixtures'
import { WRITTEN_AT } from './helpers/fixtures'
import { newEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { readEvents } from '../src/database/eventsTable'
import { readAgentActivity } from '../src/database/liveTable'
import { saveLawBook } from '../src/laws/saveLawBook'
import { onSessionStart } from '../src/hooks/sessionStart'
import { useTempRepo } from './helpers/tempRepo'
import { onUserPromptSubmit } from '../src/hooks/userPromptSubmit'
import { vi } from 'vitest'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const git = gitSaying()

// The hooks write at the clock's time: it stands an hour after the events the tests write
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.parse(WRITTEN_AT) + 60 * 60 * 1000)
})
afterEach(() => {
  vi.useRealTimers()
})

const questionEvent = (text: string) => {
  return newEvent('awaiting-owner', { question: text, options: ['a', 'b'], pick: 'a' })
}
const hookEvent = (type: NewEvent['type'], body: object) => {
  return newEvent(type, { by: 'hook', ...body })
}
const stopOf = (agent: string) => {
  return { agent_id: agent, agent_type: 'general-purpose', last_assistant_message: 'done' }
}
const typesWritten = () => {
  return valuesOf(readEvents(repo.path), 'type')
}
const additionalContextOf = (printed: string): string => {
  // The cast holds because a hook that adds context prints this shape
  return (JSON.parse(printed) as { hookSpecificOutput: { additionalContext: string } }).hookSpecificOutput
    .additionalContext
}

describe(onSessionStart.name, () => {
  it('records the start, prints the status, what needs the lead, then where the laws are', () => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      questionEvent('Build it?'),
      newEvent('work-opened', { work: 'w-3-x', title: 'x' }),
      hookEvent('agent-joined', { work: 'w-3-x', agent: 'a1', role: 'builder' }),
      hookEvent('agent-reported', { work: 'w-3-x', agent: 'a1', did: 'built' })
    )
    const printed = onSessionStart({ source: 'startup', session_id: 's1' }, repo.path, git)
    expect(valuesOf(readEvents(repo.path), 'type')).toContain('session-started')
    expect(printed).toContain('Build it?')
    expect(printed).toContain('Needs your attention (the lead):\n- the builder a1 of w-3-x has reported')
    expect(printed.trimEnd().endsWith('use one only as LAW-1 says.')).toBe(true)
    expect(onSessionStart({}, repo.path, git)).toBe('')
  })
})

describe(onUserPromptSubmit.name, () => {
  it('settles the question a line answers, says a number nobody asked, and a plain message is quiet', () => {
    writeEvents(repo.path, WRITTEN_AT, questionEvent('Build it?'))
    expect(additionalContextOf(onUserPromptSubmit({ prompt: 'ok\nQ1: build' }, repo.path, git))).toContain(
      'Q1 is answered: build'
    )
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'settled', how: 'answered', answer: 'build' })
    expect(onUserPromptSubmit({ prompt: 'Q1: again\nQ9 yes' }, repo.path, git)).toContain('was settled before')
    expect(onUserPromptSubmit({ prompt: 'Q9 yes' }, repo.path, git)).toContain('no question has that number')
    expect(onUserPromptSubmit({ prompt: 'hello' }, repo.path, git)).toBe('')
  })

  it('tells what the owner asked on the site to start, and what they held, with what to do, once', () => {
    const input = { prompt: 'hello', session_id: 's1' }
    onSessionStart({ source: 'startup', session_id: 's1' }, repo.path, git)
    const asked = { by: 'owner', queued: 'b-1-x' }
    const held = { by: 'owner', task: 't-1-fix', until: 'the release', starts: 'on-word' }
    writeEvents(repo.path, WRITTEN_AT, newEvent('start-asked', asked), newEvent('held', held))
    const told = additionalContextOf(onUserPromptSubmit(input, repo.path, git))
    expect(told).toContain('- Start b-1-x: run yarn work start b-1-x now, and begin it')
    expect(told).toContain('- Hold t-1-fix until the release: it is held now, so start nothing more of it')
    expect(onUserPromptSubmit(input, repo.path, git)).toBe('')
  })
})

const brief = { prompt: 'Work: w-3-x.builder\nDo it', description: 'build' }

describe(onAgentDispatched.name, () => {
  it('records the dispatch of an agent of an open work', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-3-x', title: 'x' }))
    expect(onAgentDispatched({ tool_input: brief }, repo.path, git)).toBe('')
    expect(valuesOf(readEvents(repo.path), 'type')).toEqual(['work-opened', 'agent-dispatched'])
  })

  it('should record a lookup for a brief that names no work, and rewrite nothing', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('task-opened', { task: 't-1-fix', title: 'fix' }))
    for (const prompt of ['Do it', 'Task: t-1-fix\nDo it']) {
      expect(onAgentDispatched({ tool_input: { prompt, description: 'look' } }, repo.path, git)).toBe('')
      expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-dispatched', what: 'look' })
      expect(readEvents(repo.path).at(-1)).not.toHaveProperty('work')
      expect(readEvents(repo.path).at(-1)).not.toHaveProperty('task')
    }
  })

  it('should refuse a brief that names a work that is not open', () => {
    const printed = onAgentDispatched({ tool_input: { prompt: 'Work: w-9-gone.builder\nDo it' } }, repo.path, git)
    expect(printed).toContain('"permissionDecision":"deny"')
    expect(printed).toContain('w-9-gone is not open')
    expect(readEvents(repo.path)).toEqual([])
  })
})

describe(onAgentJoined.name, () => {
  const joinedInput = (prompt: string, call: string) => {
    return { tool_input: { prompt, description: 'fix' }, tool_response: { agentId: 'a1' }, tool_use_id: call }
  }

  it("should tie a joined agent to its work by its dispatch's call, else by its brief", () => {
    writeEvents(repo.path, WRITTEN_AT, hookEvent('agent-dispatched', { work: 'w-1-x', what: 'fix', call: 'c1' }))
    onAgentJoined(joinedInput('Work: w-2-other\nDo it', 'c1'), repo.path)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-joined', agent: 'a1', work: 'w-1-x' })
    onAgentJoined(joinedInput('Work: w-2-other\nDo it', 'unknown'), repo.path)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-joined', agent: 'a1', work: 'w-2-other' })
  })
})

describe(onAgentReported.name, () => {
  it('should record a report with the task of its agent join', () => {
    writeEvents(repo.path, WRITTEN_AT, hookEvent('agent-joined', { task: 't-1-fix', agent: 'a1', role: 'agent' }))
    onAgentReported(stopOf('a1'), repo.path, git)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-reported', task: 't-1-fix', did: 'done' })
    expect(typesWritten()).not.toContain('task-closed')
  })
})

describe(isSamePath.name, () => {
  const onPlatform = (platform: NodeJS.Platform, compare: () => boolean): boolean => {
    const own = Object.getOwnPropertyDescriptor(process, 'platform')
    Object.defineProperty(process, 'platform', { value: platform })
    try {
      return compare()
    } finally {
      // there is one: process has its platform
      Object.defineProperty(process, 'platform', own!)
    }
  }

  it('tells two directories whose names differ in case apart, but on Windows', () => {
    const differInCase = () => {
      return isSamePath('/repo/Work', '/repo/work')
    }
    expect([onPlatform('linux', differInCase), onPlatform('win32', differInCase)]).toEqual([false, true])
    expect(isSamePath('/repo/x/..', '/repo')).toBe(true)
  })
})

describe(onAgentStarted.name, () => {
  it('gives a sub agent of any type the laws, and nothing for an input with no type', async () => {
    await saveLawBook(repo.path, LAW_BOOK)
    expect(additionalContextOf(onAgentStarted({ agent_type: 'Explore' }, repo.path))).toContain(
      'Never force a push.'
    )
    expect([onAgentStarted({}, repo.path), onAgentStarted(['Explore'], repo.path)]).toEqual(['', ''])
  })
})

describe(onAgentToolCall.name, () => {
  it('passes over the lead own calls, and notes what an agent does and did last: the description, never the command', () => {
    const tool_input = { command: 'echo SECRET', description: 'run the tests' }
    const call = { cwd: repo.path, tool_name: 'Bash', agent_id: 'a1', tool_input }
    onAgentToolCall({ ...call, agent_id: undefined }, repo.path, git)
    expect(readAgentActivity(repo.path, 'a1')).toBeUndefined()
    onAgentToolCall({ ...call, hook_event_name: 'PreToolUse' }, repo.path, git)
    expect(readAgentActivity(repo.path, 'a1')).toMatchObject({ doing: { what: 'run the tests' }, byShell: true })
    onAgentToolCall({ ...call, hook_event_name: 'PostToolUse' }, repo.path, git)
    const entry = readAgentActivity(repo.path, 'a1')
    expect([entry?.did?.what, entry?.doing]).toEqual(['run the tests', undefined])
    expect(JSON.stringify(entry)).not.toContain('SECRET')
  })

  it('should leave only the step that runs now at the start and at the end of a tool call', () => {
    const call = (event: string, tool_name: string, tool_use_id: string, tool_input: object) => {
      const input = { cwd: repo.path, agent_id: 'a1', hook_event_name: event, tool_name, tool_use_id, tool_input }
      onAgentToolCall(input, repo.path, git)
      return readAgentActivity(repo.path, 'a1')?.step
    }
    const since = () => {
      return new Date().toISOString()
    }
    const file = { file_path: path.join(repo.path, 'src', 'a.ts') }
    const reading = { call: 'c1', what: 'Read: src/a.ts', since: since() }
    expect(call('PreToolUse', 'Read', 'c1', file)).toEqual(reading)
    vi.advanceTimersByTime(1000)
    expect(call('PostToolUse', 'Read', 'c1', file)).toEqual({ call: 'c1', since: since() })
    vi.advanceTimersByTime(1000)
    const tool_input = { command: 'echo SECRET', description: 'run the tests' }
    const testing = { call: 'c2', what: 'Bash: run the tests', since: since() }
    expect(call('PreToolUse', 'Bash', 'c2', tool_input)).toEqual(testing)
    vi.advanceTimersByTime(1000)
    expect(call('PostToolUse', 'Bash', 'c2', tool_input)).toEqual({ call: 'c2', since: since() })
  })

  it('should print the advice to wait before a command that sleeps long, and refuse nothing', () => {
    const printedAt = (event: string, command: string, agent_id?: string) => {
      const input = {
        cwd: repo.path,
        agent_id,
        hook_event_name: event,
        tool_name: 'Bash',
        tool_input: { command },
      }
      return onAgentToolCall(input, repo.path, git)
    }
    const printed = JSON.parse(printedAt('PreToolUse', 'sleep 60', 'a1'))
    expect(printed).toEqual({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        additionalContext: expect.stringContaining('use yarn work wait'),
      },
    })
    expect(printedAt('PreToolUse', 'sleep 5', 'a1')).toBe('')
    expect(printedAt('PostToolUse', 'sleep 60', 'a1')).toBe('')
    expect(printedAt('PreToolUse', 'sleep 60')).toBe('')
  })
})

describe('an agent of a session that started anew', () => {
  const join = (session?: string, agentId = 'a1') => {
    const call = { tool_input: brief, tool_response: { agentId }, tool_use_id: agentId }
    onAgentJoined({ ...call, ...(session ? { session_id: session } : {}) }, repo.path)
  }
  const startSession = (source: string, session_id: string) => {
    vi.advanceTimersByTime(1000)
    onSessionStart({ source, session_id }, repo.path, git)
  }
  const stateOf = (id: string) => {
    const { works } = gatherStatus(repo.path, { run: git, laws: [] })
    const agent = works
      .flatMap((work) => {
        return work.agents
      })
      .find((one) => {
        return one.id === id
      })
    return agent && agentStateAt(agent, Date.now())
  }
  const state = () => {
    return stateOf('a1')
  }
  beforeEach(() => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-3-x', title: 'x' }))
  })

  it.each(['startup', 'resume'])(
    'should be ended at once by a later start or resume of its session, with no report: %s',
    (source) => {
      join('s1')
      expect(state()).toBe('running')
      startSession(source, 's1')
      expect(state()).toBe('ended')
      expect(typesWritten()).not.toContain('agent-reported')
    }
  )

  it('should not be ended by a compact, by a start of another session, or when its join names no session', () => {
    join('s1')
    join(undefined, 'a2')
    startSession('compact', 's1')
    startSession('startup', 's2')
    startSession('resume', 's2')
    expect([stateOf('a1'), stateOf('a2')]).toEqual(['running', 'running'])
    startSession('resume', 's1')
    expect([stateOf('a1'), stateOf('a2')]).toEqual(['ended', 'running'])
  })

  it('should run again at a later sign of life', () => {
    join('s1')
    startSession('resume', 's1')
    vi.advanceTimersByTime(1000)
    onAgentToolCall({ cwd: repo.path, agent_id: 'a1', tool_name: 'Read' }, repo.path, git)
    expect(state()).toBe('running')
  })

  it('should run again from its start hook after its report, however soon, also once a tool call is over', () => {
    join('s1')
    onAgentReported(stopOf('a1'), repo.path, git)
    expect(state()).toBe('reported')
    vi.advanceTimersByTime(1000)
    onAgentStarted({ agent_id: 'a1', agent_type: 'general-purpose' }, repo.path)
    expect(state()).toBe('running')
    const call = { cwd: repo.path, agent_id: 'a1', tool_name: 'Bash', tool_input: { command: 'ls' } }
    onAgentToolCall({ ...call, hook_event_name: 'PreToolUse' }, repo.path, git)
    onAgentToolCall({ ...call, hook_event_name: 'PostToolUse' }, repo.path, git)
    expect(state()).toBe('running')
  })
})

describe('onAgentDispatched, the stop of a held work', () => {
  const dispatch = (line: string) => {
    return onAgentDispatched({ tool_input: { prompt: `${line}\nDo it`, description: 'x' } }, repo.path, git)
  }
  beforeEach(() => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('work-opened', { work: 'w-3-x', title: 'x' }),
      newEvent('held', { work: 'w-3-x', until: 'the release', starts: 'on-word' })
    )
  })

  it('should refuse a brief of any role of a held work, until it is started', () => {
    for (const line of ['Work: w-3-x.subtask-1', 'Work: w-3-x.plan', 'Work: w-3-x']) {
      const printed = dispatch(line)
      expect(printed, line).toContain('"permissionDecision":"deny"')
      expect(printed, line).toContain('w-3-x is on hold until the release, and yarn work start w-3-x ends')
    }
    expect(typesWritten()).not.toContain('agent-dispatched')
    writeEvents(repo.path, WRITTEN_AT, newEvent('started', { work: 'w-3-x' }))
    expect(dispatch('Work: w-3-x')).toBe('')
    expect(typesWritten()).toContain('agent-dispatched')
  })

  it('should let the agent start and say so on stderr when the check throws', () => {
    let reads = 0
    // The first read of the brief is the check's own
    const tool_input = {
      get prompt(): string {
        reads++
        if (reads === 1) {
          throw new Error('boom')
        }
        return 'Work: w-3-x\nDo it'
      },
      description: 'x',
    }
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    try {
      expect(onAgentDispatched({ tool_input }, repo.path, git)).toBe('')
      expect(stderr).toHaveBeenCalledWith('The check of the brief of a sub agent failed, so it starts: boom\n')
    } finally {
      stderr.mockRestore()
    }
    expect(typesWritten()).toContain('agent-dispatched')
  })
})

describe('onAgentDispatched, the stop of a subtask out of order', () => {
  const SPEC = [
    '### Subtask 1: A (build, opus)',
    '### Subtask 2: B (review, sonnet)',
    '### Subtask 3: C (tests, sonnet)',
    '### Subtask 4: D (gate: yarn prepush)',
  ].join('\n')
  const subtaskBrief = (role: string, model = 'opus') => {
    return { tool_input: { prompt: `Work: w-3-x.${role}\nDo it`, description: 'build', model } }
  }
  const openWork = () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-3-x', title: 'x' }))
    writeFileIn(repo.path, '.work/2026-12-01-w-3-x/spec.md', SPEC)
  }
  const typesWritten = () => {
    return valuesOf(readEvents(repo.path), 'type')
  }

  it('should refuse a subtask out of order by the JSON of a PreToolUse deny, and record no dispatch then', () => {
    openWork()
    const printed = onAgentDispatched(subtaskBrief('subtask-2', 'sonnet'), repo.path, git)
    // The cast holds because a refusal prints this shape
    const { hookSpecificOutput } = JSON.parse(printed) as { hookSpecificOutput: Record<string, string> }
    expect(hookSpecificOutput).toMatchObject({ hookEventName: 'PreToolUse', permissionDecision: 'deny' })
    expect(hookSpecificOutput.permissionDecisionReason).toContain('w-3-x is not at subtask 2 now')
    expect(typesWritten()).toEqual(['work-opened'])
    expect(onAgentDispatched(subtaskBrief('subtask-1', 'sonnet'), repo.path, git)).toContain('runs on opus')
    expect(typesWritten()).toEqual(['work-opened'])
    expect(onAgentDispatched(subtaskBrief('subtask-1'), repo.path, git)).toBe('')
    expect(typesWritten()).toEqual(['work-opened', 'agent-dispatched'])
  })

  it('should let a role that is no subtask start as before', () => {
    openWork()
    expect(onAgentDispatched(subtaskBrief('builder'), repo.path, git)).toBe('')
    expect(typesWritten()).toEqual(['work-opened', 'agent-dispatched'])
  })

  it('should let the agent start, record its dispatch and say so on stderr when the check throws', () => {
    openWork()
    let reads = 0
    // The first read of the brief is the check's own: it throws, and the dispatch reads it again
    const tool_input = {
      get prompt(): string {
        reads++
        if (reads === 1) {
          throw new Error('boom')
        }
        return 'Work: w-3-x.subtask-2\nDo it'
      },
      description: 'build',
    }
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    try {
      expect(onAgentDispatched({ tool_input }, repo.path, git)).toBe('')
      expect(stderr).toHaveBeenCalledWith('The check of the brief of a sub agent failed, so it starts: boom\n')
    } finally {
      stderr.mockRestore()
    }
    expect(typesWritten()).toEqual(['work-opened', 'agent-dispatched'])
  })
})
