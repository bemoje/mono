import { agentDispatched } from '../hooks/agentHooks'
import { agentJoined } from '../hooks/agentHooks'
import { agentReported } from '../hooks/agentHooks'
import { agentToolCall } from '../hooks/agentToolCall'
import { describe } from 'vitest'
import { dispatchOf } from '../pieces/agentWork'
import { expect } from 'vitest'
import { gitSaying } from './helpers/workRepo'
import { it } from 'vitest'
import { keptAgentTexts } from '../status/agentTexts'
import { lead } from './helpers/workRepo'
import { markSessionStart } from '../events/toldMarks'
import { pick } from './helpers/workRepo'
import { readAgentTexts } from '../status/agentTexts'
import { readEvents } from '../events/eventStore'
import { readLive } from '../status/statusLive'
import { sessionStart } from '../hooks/sessionStart'
import { useTempRepo } from './helpers/workRepo'
import { userPromptSubmit } from '../hooks/userPromptSubmit'
import { writeEvents } from './helpers/workRepo'

const repo = useTempRepo()
const git = gitSaying()
const WRITTEN_AT = '2026-12-01T10:00:00Z'
const question = (text: string) => {
  return lead('awaiting-owner', { question: text, options: ['a', 'b'] })
}
const hooked = (type: string, body: object) => {
  return lead(type, { by: 'hook', ...body })
}
const sentTo = (printed: string): string => {
  return (JSON.parse(printed) as { hookSpecificOutput: { additionalContext: string } }).hookSpecificOutput
    .additionalContext
}

describe(sessionStart.name, () => {
  it('records the start, prints the status, what needs the lead, then where the laws are', () => {
    writeEvents(
      repo.path,
      WRITTEN_AT,
      question('Build it?'),
      lead('work-opened', { work: 'w-3-x', title: 'x' }),
      hooked('agent-joined', { work: 'w-3-x', agent: 'a1', role: 'builder' }),
      hooked('agent-reported', { work: 'w-3-x', agent: 'a1', did: 'built' })
    )
    const printed = sessionStart({ source: 'startup', session_id: 's1' }, repo.path, git)
    expect(pick(readEvents(repo.path), 'type')).toContain('session-started')
    expect(printed).toContain('Build it?')
    expect(printed).toContain('Needs your attention (the lead):\n- the builder a1 of w-3-x has reported')
    expect(printed.trimEnd().endsWith('use one only as LAW-1 says.')).toBe(true)
    expect(sessionStart({}, repo.path, git)).toBe('')
  })
})

describe(userPromptSubmit.name, () => {
  it('settles the question a line answers, says a number nobody asked, and a plain message is quiet', () => {
    writeEvents(repo.path, WRITTEN_AT, question('Build it?'))
    expect(sentTo(userPromptSubmit({ prompt: 'ok\nQ1: build' }, repo.path, git))).toContain(
      'Q1 is answered: build'
    )
    expect(readEvents(repo.path).at(-1)).toMatchObject({ type: 'settled', how: 'answered', answer: 'build' })
    expect(userPromptSubmit({ prompt: 'Q1: again\nQ9 yes' }, repo.path, git)).toContain('was settled before')
    expect(userPromptSubmit({ prompt: 'Q9 yes' }, repo.path, git)).toContain('no question has that number')
    expect(userPromptSubmit({ prompt: 'hello' }, repo.path, git)).toBe('')
  })

  it('tells each session what the owner did on the site since it was told, once, at most 20 lines', () => {
    markSessionStart(repo.path, 's1')
    markSessionStart(repo.path, 's2')
    const [asked] = writeEvents(repo.path, WRITTEN_AT, question('Ship?'))
    const note = (n: number) => {
      return lead('note', { by: 'owner', text: `n${n}` })
    }
    const answer = lead('settled', { by: 'owner', event: asked!.id, how: 'answered', answer: 'yes' })
    writeEvents(
      repo.path,
      WRITTEN_AT,
      answer,
      ...Array.from({ length: 21 }, (_, n) => {
        return note(n)
      })
    )
    const prompt = (session_id: string) => {
      return userPromptSubmit({ prompt: 'hi', session_id }, repo.path, git)
    }
    const told = sentTo(prompt('s1'))
    expect(told).toContain('Q1 (Ship?): yes')
    expect(told.match(/^- /gm)).toHaveLength(20)
    expect(told).toContain('(and 2 more')
    expect([prompt('s1'), prompt('s2').includes('Q1 (Ship?): yes')]).toEqual(['', true])
  })
})

describe('what the hooks learn of an agent', () => {
  const brief = { prompt: 'Work: w-3-x.builder\nDo it', description: 'build' }

  it('dispatchOf records the piece, role, kind and model of an open piece, and says when it is not open', () => {
    const input = { ...brief, subagent_type: 'general-purpose', model: 'opus' }
    expect(dispatchOf(input, ['w-3-x']).event).toMatchObject({
      work: 'w-3-x',
      role: 'builder',
      kind: 'general-purpose',
    })
    expect(dispatchOf(input, []).say).toContain('no open piece')
    expect(dispatchOf({ prompt: 'First line\nsecond' }, []).event).toMatchObject({ what: 'First line' })
  })

  it('the hooks record the dispatch, the joining and the report, and keep the brief and the whole report', () => {
    agentDispatched({ tool_input: brief }, repo.path)
    agentJoined({ tool_input: brief, tool_response: { agentId: 'a1' } }, repo.path)
    const stop = { agent_id: 'a1', agent_type: 'general-purpose', last_assistant_message: 'y'.repeat(900) }
    agentReported(stop, repo.path, git)
    expect(pick(readEvents(repo.path), 'type')).toEqual(['agent-dispatched', 'agent-joined', 'agent-reported'])
    expect(readAgentTexts(repo.path, 'a1')).toMatchObject({ brief: brief.prompt, report: 'y'.repeat(900) })
    expect(keptAgentTexts(repo.path).get('a1')).toEqual({ brief: true, report: true })
  })
})

describe(agentToolCall.name, () => {
  it('passes over the lead own calls, and notes what an agent does and did last: the description, never the command', () => {
    const tool_input = { command: 'echo SECRET', description: 'run the tests' }
    const call = { cwd: repo.path, tool_name: 'Bash', agent_id: 'a1', tool_input }
    agentToolCall({ ...call, agent_id: undefined }, repo.path, git)
    expect(readLive(repo.path, 'a1')).toBeUndefined()
    agentToolCall({ ...call, hook_event_name: 'PreToolUse' }, repo.path, git)
    expect(readLive(repo.path, 'a1')).toMatchObject({ doing: { what: 'run the tests' }, byShell: true })
    agentToolCall({ ...call, hook_event_name: 'PostToolUse' }, repo.path, git)
    const entry = readLive(repo.path, 'a1')!
    expect([entry.did?.what, entry.doing]).toEqual(['run the tests', undefined])
    expect(JSON.stringify(entry)).not.toContain('SECRET')
  })
})
