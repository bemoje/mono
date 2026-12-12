import { describe } from 'vitest'
import { dispatchOf } from '../pieces/agentWork'
import { expect } from 'vitest'
import { it } from 'vitest'
import { joinedOf } from '../pieces/agentWork'
import { reportedOf } from '../pieces/agentWork'
import { workEvent } from './helpers/workEvent'

const BRIEF = 'Work: w-7-laws.reviewer\n\nReview the laws.'

describe(dispatchOf.name, () => {
  it('should record the dispatch with its piece, role, kind and model when the brief names an open piece', () => {
    const input = {
      description: 'Review the laws',
      prompt: BRIEF,
      subagent_type: 'general-purpose',
      model: 'sonnet',
    }
    expect(dispatchOf(input, ['w-7-laws'])).toEqual({
      event: {
        type: 'agent-dispatched',
        by: 'hook',
        work: 'w-7-laws',
        what: 'Review the laws',
        role: 'reviewer',
        kind: 'general-purpose',
        model: 'sonnet',
      },
    })
  })

  it('should record an agent with no piece, and say nothing: most agents belong to none', () => {
    expect(dispatchOf({ description: 'Find the config', prompt: 'Where is it?' }, ['w-7-laws'])).toEqual({
      event: { type: 'agent-dispatched', by: 'hook', what: 'Find the config' },
    })
  })

  it('should say so when the brief names a piece that is not open, and record the agent without it', () => {
    const { event, say } = dispatchOf({ description: 'Review', prompt: BRIEF }, ['w-8-other'])
    expect(event).toEqual({ type: 'agent-dispatched', by: 'hook', what: 'Review', role: 'reviewer' })
    expect(say).toMatch(/w-7-laws, which is no open piece of work/)
  })

  it('should take the first line of the brief where there is no description, and say when there is neither', () => {
    const long = `${'x'.repeat(200)}\nsecond line`
    expect(dispatchOf({ prompt: long }, []).event).toMatchObject({ what: 'x'.repeat(120) })
    expect(dispatchOf({}, []).event).toMatchObject({ what: '(no description)' })
    expect(dispatchOf(undefined, []).event).toMatchObject({ what: '(no description)' })
  })
})

describe(joinedOf.name, () => {
  it('should tie the new agent to the piece its brief names, with the role or without', () => {
    expect(joinedOf({ prompt: BRIEF, description: 'Review the laws' }, { agentId: 'a54' })).toEqual({
      type: 'agent-joined',
      by: 'hook',
      work: 'w-7-laws',
      agent: 'a54',
      role: 'reviewer',
      what: 'Review the laws',
    })
    expect(joinedOf({ prompt: 'Work: w-7-laws' }, { agentId: 'a54' })).toMatchObject({ role: 'agent' })
  })

  it('should find the ID in the text of a response, as a call run in the background gives it', () => {
    expect(joinedOf({ prompt: BRIEF }, 'Async agent launched. agentId: a9f-1')).toMatchObject({ agent: 'a9f-1' })
    expect(joinedOf({ prompt: BRIEF }, { content: [{ text: 'agentId: b7' }] })).toMatchObject({ agent: 'b7' })
  })

  it('should record nothing for a brief that names no piece, or a response with no ID', () => {
    expect(joinedOf({ prompt: 'Where is it?' }, { agentId: 'a54' })).toBeUndefined()
    expect(joinedOf({ prompt: BRIEF }, { status: 'done' })).toBeUndefined()
    expect(joinedOf({ prompt: BRIEF }, undefined)).toBeUndefined()
    expect(joinedOf(undefined, { agentId: 'a54' })).toBeUndefined()
  })
})

describe(reportedOf.name, () => {
  const joined = workEvent(1, '2026-12-12T10:00:00.000Z', {
    type: 'agent-joined',
    by: 'hook',
    work: 'w-7-laws',
    agent: 'a54',
    role: 'reviewer',
  })

  it("should record the agent's last message, with its piece when it joined one", () => {
    const input = { agent_id: 'a54', agent_type: 'general-purpose', last_assistant_message: ' All is well. ' }
    expect(reportedOf(input, [joined])).toEqual({
      type: 'agent-reported',
      by: 'hook',
      work: 'w-7-laws',
      agent: 'a54',
      did: 'All is well.',
      kind: 'general-purpose',
    })
    expect(reportedOf({ ...input, agent_id: 'other' }, [joined])).not.toHaveProperty('work')
  })

  it('should keep the first 500 characters of a long message, and say when there was none', () => {
    const input = { agent_id: 'a54', agent_type: 'Explore' }
    const did = reportedOf({ ...input, last_assistant_message: 'y'.repeat(600) }, [])?.type
    expect(did).toBe('agent-reported')
    expect(reportedOf({ ...input, last_assistant_message: 'y'.repeat(600) }, [])).toMatchObject({
      did: `${'y'.repeat(497)}...`,
    })
    expect(reportedOf({ ...input, last_assistant_message: 'y'.repeat(500) }, [])).toMatchObject({
      did: 'y'.repeat(500),
    })
    expect(reportedOf(input, [])).toMatchObject({ did: '(it said nothing at its end)' })
  })

  it("should record nothing for one of Claude Code's own small agents, or for no input", () => {
    expect(reportedOf({ agent_id: 'a54', agent_type: '' }, [])).toBeUndefined()
    expect(reportedOf({ agent_type: 'Explore' }, [])).toBeUndefined()
    expect(reportedOf('nothing', [])).toBeUndefined()
  })
})
