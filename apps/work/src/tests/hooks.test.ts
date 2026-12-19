import type { NewEvent } from '../events/writtenEvent'
import { afterEach } from 'vitest'
import { onAgentDispatched } from '../hooks/agentHooks'
import { onAgentJoined } from '../hooks/agentHooks'
import { onAgentReported } from '../hooks/agentHooks'
import { onAgentStarted } from '../hooks/agentHooks'
import { onAgentToolCall } from '../hooks/agentToolCall'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gitSaying } from './helpers/fixtures'
import { isSamePath } from '../isSamePath'
import { it } from 'vitest'
import { LAW_BOOK } from './helpers/fixtures'
import { WRITTEN_AT } from './helpers/fixtures'
import { newEvent } from './helpers/fixtures'
import { valuesOf } from './helpers/assertions'
import { readEvents } from '../database/eventsTable'
import { readAgentActivity } from '../database/liveTable'
import { saveLawBook } from '../laws/saveLawBook'
import { onSessionStart } from '../hooks/sessionStart'
import { useTempRepo } from './helpers/tempRepo'
import { onUserPromptSubmit } from '../hooks/userPromptSubmit'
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
  return newEvent('awaiting-owner', { question: text, options: ['a', 'b'] })
}
const hookEvent = (type: NewEvent['type'], body: object) => {
  return newEvent(type, { by: 'hook', ...body })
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
})

const brief = { prompt: 'Work: w-3-x.builder\nDo it', description: 'build' }

describe(onAgentDispatched.name, () => {
  it('records the dispatch of an agent of an open work', () => {
    writeEvents(repo.path, WRITTEN_AT, newEvent('work-opened', { work: 'w-3-x', title: 'x' }))
    expect(onAgentDispatched({ tool_input: brief }, repo.path, git)).toBe('')
    expect(valuesOf(readEvents(repo.path), 'type')).toEqual(['work-opened', 'agent-dispatched'])
  })

  it.todo('should open a task for a brief that names neither and begin the brief with its line')
  it.todo('should open a task for a brief that names a work or a task that is not open, and say so')
  it.todo('should give two agents dispatched at once two tasks')
  it.todo('should start the agent unchanged when opening its task fails')
  it.todo('should rewrite the brief with the permission decision allow')
  it.todo('should go by the first line that names a work or a task, so a rewritten brief is of its new task')
})

describe(onAgentJoined.name, () => {
  it.todo("should tie a joined agent to its task by its brief, else by its dispatch's call")
  it.todo('should close the task the hook opened when its foreground agent reported before it joined')
})

describe(onAgentReported.name, () => {
  it.todo('should close the task the hook opened when its agent reports and it has no commit')
  it.todo('should leave open a task with a commit, and one the lead opened')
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

  it('tells two folders whose names differ in case apart, but on Windows', () => {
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
      expect(stderr).toHaveBeenCalledWith('The check of the subtask of a sub agent failed, so it starts: boom\n')
    } finally {
      stderr.mockRestore()
    }
    expect(typesWritten()).toEqual(['work-opened', 'agent-dispatched'])
  })
})
