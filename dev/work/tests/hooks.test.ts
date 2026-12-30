import type { NewEvent } from '../src/events/writtenEvent'
import type { RunGit } from '../src/git/runGit'
import { afterEach } from 'vitest'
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
const rewrittenOf = (printed: string) => {
  // The cast holds because a hook that rewrites the input prints this shape
  const { hookSpecificOutput } = JSON.parse(printed) as {
    hookSpecificOutput: {
      hookEventName: string
      permissionDecision: string
      additionalContext: string
      updatedInput: { prompt: string }
    }
  }
  return hookSpecificOutput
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

  it('should open a task for a brief that names neither and begin the brief with its line', () => {
    const printed = onAgentDispatched({ tool_input: { prompt: 'Do it', description: 'fix typo' } }, repo.path, git)
    expect(rewrittenOf(printed).updatedInput.prompt).toBe('Task: t-1-fix-typo\n\nDo it')
    expect(readEvents(repo.path)).toMatchObject([
      { type: 'task-opened', by: 'hook', task: 't-1-fix-typo' },
      { type: 'agent-dispatched', task: 't-1-fix-typo' },
    ])
  })

  it('should open a task for a brief that names a work or a task that is not open, and say so', () => {
    const printed = onAgentDispatched({ tool_input: { prompt: 'Work: w-9-gone.builder\nDo it' } }, repo.path, git)
    expect(rewrittenOf(printed).additionalContext).toContain('The brief names w-9-gone, which is not open')
    const second = onAgentDispatched({ tool_input: { prompt: 'Task: t-9-gone\nDo it' } }, repo.path, git)
    expect(rewrittenOf(second).additionalContext).toContain('The brief names t-9-gone, which is not open')
    expect(valuesOf(readEvents(repo.path), 'type')).toEqual([
      'task-opened',
      'agent-dispatched',
      'task-opened',
      'agent-dispatched',
    ])
  })

  it('should give two agents dispatched at once two tasks', () => {
    const dispatch = () => {
      const { prompt } = rewrittenOf(
        onAgentDispatched({ tool_input: { prompt: 'Do it', description: 'fix' } }, repo.path, git)
      ).updatedInput
      return prompt.split('\n')[0]
    }
    expect([dispatch(), dispatch()]).toEqual(['Task: t-1-fix', 'Task: t-2-fix'])
  })

  it('should start the agent unchanged when opening its task fails', () => {
    const tool_input = {
      prompt: 'Do it',
      get description(): string {
        throw new Error('boom')
      },
    }
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    try {
      expect(onAgentDispatched({ tool_input }, repo.path, git)).toBe('')
      expect(stderr).toHaveBeenCalledWith('No task was opened for the agent, so it starts as it is: boom\n')
    } finally {
      stderr.mockRestore()
    }
    expect(readEvents(repo.path)).toEqual([])
  })

  it('should rewrite the brief with the permission decision allow', () => {
    const tool_input = { prompt: 'Do it', description: 'fix typo', model: 'haiku' }
    const output = rewrittenOf(onAgentDispatched({ tool_input }, repo.path, git))
    expect(output).toMatchObject({ hookEventName: 'PreToolUse', permissionDecision: 'allow' })
    expect(output.updatedInput).toEqual({ ...tool_input, prompt: 'Task: t-1-fix-typo\n\nDo it' })
  })

  it('should go by the first line that names a work or a task, so a rewritten brief is of its new task', () => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('work-opened', { work: 'w-3-x', title: 'x' }),
      newEvent('task-opened', { task: 't-1-fix', title: 'fix' })
    )
    const prompt = 'Task: t-1-fix\n\nWork: w-3-x.builder\nDo it'
    expect(onAgentDispatched({ tool_input: { prompt } }, repo.path, git)).toBe('')
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-dispatched', task: 't-1-fix' })
    expect(readEvents(repo.path).at(-1)).not.toHaveProperty('work')
  })
})

describe(onAgentJoined.name, () => {
  const joinedInput = (prompt: string, call: string) => {
    return { tool_input: { prompt, description: 'fix' }, tool_response: { agentId: 'a1' }, tool_use_id: call }
  }

  it("should tie a joined agent to its task by its dispatch's call, else by its brief", () => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('task-opened', { task: 't-1-fix', title: 'fix' }),
      newEvent('task-opened', { task: 't-2-other', title: 'other' }),
      hookEvent('agent-dispatched', { task: 't-1-fix', what: 'fix', call: 'c1' })
    )
    onAgentJoined(joinedInput('Task: t-2-other\nDo it', 'c1'), repo.path, git)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-joined', agent: 'a1', task: 't-1-fix' })
    onAgentJoined(joinedInput('Task: t-2-other\nDo it', 'unknown'), repo.path, git)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'agent-joined', agent: 'a1', task: 't-2-other' })
  })

  it('should close the task the hook opened when its foreground agent reported before it joined', () => {
    const dispatched = onAgentDispatched(
      { tool_use_id: 'c1', tool_input: { prompt: 'Do it', description: 'fix' } },
      repo.path,
      git
    )
    const { prompt } = rewrittenOf(dispatched).updatedInput
    onAgentReported(stopOf('a1'), repo.path, git)
    expect(typesWritten()).not.toContain('task-closed')
    onAgentJoined(joinedInput(prompt, 'c1'), repo.path, git)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'task-closed', task: 't-1-fix', outcome: 'done' })
  })
})

describe(onAgentReported.name, () => {
  const dispatchAndJoin = (run: RunGit) => {
    const dispatched = onAgentDispatched(
      { tool_use_id: 'c1', tool_input: { prompt: 'Do it', description: 'fix' } },
      repo.path,
      run
    )
    const { prompt } = rewrittenOf(dispatched).updatedInput
    const joined = { tool_input: { prompt }, tool_response: { agentId: 'a1' }, tool_use_id: 'c1' }
    onAgentJoined(joined, repo.path, run)
  }

  it('should close the task the hook opened when its agent reports and it has no commit', () => {
    dispatchAndJoin(git)
    onAgentReported(stopOf('a1'), repo.path, git)
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'task-closed', by: 'hook', task: 't-1-fix' })
  })

  it('should leave open a task with a commit, and one the lead opened', () => {
    dispatchAndJoin(gitSaying([{ subject: 'fix', body: 'Task: t-1-fix' }]))
    onAgentReported(stopOf('a1'), repo.path, gitSaying([{ subject: 'fix', body: 'Task: t-1-fix' }]))
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('task-opened', { task: 't-2-lead', title: 'lead' }),
      hookEvent('agent-joined', { task: 't-2-lead', agent: 'a2', role: 'agent' })
    )
    onAgentReported(stopOf('a2'), repo.path, git)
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
})

describe('onAgentDispatched, the stop of a held work or task', () => {
  const hold = { until: 'the release', starts: 'on-word' }
  const dispatch = (line: string) => {
    return onAgentDispatched({ tool_input: { prompt: `${line}\nDo it`, description: 'x' } }, repo.path, git)
  }
  beforeEach(() => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      newEvent('work-opened', { work: 'w-3-x', title: 'x' }),
      newEvent('task-opened', { task: 't-1-fix', title: 'fix' }),
      newEvent('held', { work: 'w-3-x', ...hold }),
      newEvent('held', { task: 't-1-fix', ...hold })
    )
  })

  it('should refuse a brief of any role of a held work, or of a held task, until it is started', () => {
    for (const [line, handle] of [
      ['Work: w-3-x.subtask-1', 'w-3-x'],
      ['Work: w-3-x.plan', 'w-3-x'],
      ['Work: w-3-x', 'w-3-x'],
      ['Task: t-1-fix', 't-1-fix'],
    ] as const) {
      const printed = dispatch(line)
      expect(printed, line).toContain('"permissionDecision":"deny"')
      expect(printed, line).toContain(`${handle} is on hold until the release, and yarn work start ${handle} ends`)
    }
    expect(typesWritten()).not.toContain('agent-dispatched')
    writeEvents(repo.path, WRITTEN_AT, newEvent('started', { task: 't-1-fix' }))
    expect(dispatch('Task: t-1-fix')).toBe('')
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
        return 'Task: t-1-fix\nDo it'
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
