import { LAW_BOOK } from './helpers/lawBook'
import { LAW_BOOK_FILE } from '../laws/lawBookFile'
import { agentDispatched } from '../hooks/agentHooks'
import { agentJoined } from '../hooks/agentHooks'
import { agentReported } from '../hooks/agentHooks'
import { agentStarted } from '../hooks/agentHooks'
import { agentToolCall } from '../hooks/agentToolCall'
import { appendEvents } from '../events/eventStore'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gitThatSays } from './helpers/gatheredFacts'
import { it } from 'vitest'
import { lawBookText } from '../laws/lawBookFile'
import path from 'node:path'
import { readAllLive } from '../status/statusLive'
import { readEvents } from '../events/eventStore'
import { readLive } from '../status/statusLive'
import { sessionStart } from '../hooks/sessionStart'
import { useTempDir } from './helpers/useTempDir'
import { userPromptSubmit } from '../hooks/userPromptSubmit'

const git = gitThatSays()

const contextOf = (printed: string): string => {
  const answer = JSON.parse(printed) as { hookSpecificOutput: { additionalContext: string } }
  return answer.hookSpecificOutput.additionalContext
}

describe('the hooks', () => {
  const main = useTempDir()
  const events = () => {
    return readEvents(main.path)
  }
  const types = () => {
    return events().map((event) => {
      return event.type
    })
  }

  describe(sessionStart.name, () => {
    it('should record the start, make the views and print the status, then where the laws are', () => {
      appendEvents(main.path, [{ type: 'order-set', by: 'lead', list: ['the first thing'] }])
      const printed = sessionStart({ source: 'startup' }, main.path, git)
      expect(types()).toEqual(['order-set', 'session-started'])
      expect(events()[1]).toMatchObject({ by: 'hook', how: 'startup' })
      expect(printed).toMatch(/^# Work status \(made /)
      expect(printed).toContain('1. the first thing')
      expect(printed.trimEnd().endsWith('The laws are in CLAUDE.md; use one only as LAW-1 says.')).toBe(true)
      expect(fs.existsSync(path.join(main.path, '.work/status.md'))).toBe(true)
    })

    it('should print what needs the attention of the lead', () => {
      appendEvents(main.path, [
        { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' },
        { type: 'agent-joined', by: 'hook', work: 'w-1-laws', agent: 'a1', role: 'reviewer' },
        { type: 'agent-reported', by: 'hook', work: 'w-1-laws', agent: 'a1', did: 'fine' },
      ])
      const printed = sessionStart({ source: 'resume' }, main.path, git)
      expect(printed).toContain('Needs your attention (the lead):\n- the reviewer a1 of w-1-laws has reported')
    })

    it('should stay under 9,000 characters when the status and the attention lines are long, and say where the rest is', () => {
      const found = Array.from({ length: 80 }, (_, i) => {
        return { type: 'found' as const, by: 'lead' as const, where: `file ${i}`, what: 'x'.repeat(300) }
      })
      const agents = Array.from({ length: 10 }, (_, i) => {
        return [
          {
            type: 'agent-joined' as const,
            by: 'hook' as const,
            work: 'w-1-laws',
            agent: `a${i}`,
            role: 'r'.repeat(300),
          },
          { type: 'agent-reported' as const, by: 'hook' as const, work: 'w-1-laws', agent: `a${i}`, did: 'done' },
        ]
      }).flat()
      appendEvents(main.path, [
        { type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' },
        ...found,
        ...agents,
      ])
      const printed = sessionStart({ source: 'startup' }, main.path, git)
      expect(printed.length).toBeLessThanOrEqual(9000)
      expect(printed).toContain('(cut here: the rest is in .work/status.md and on the site: yarn work serve)')
      // What needs attention and where the laws are is never cut
      expect(printed).toContain('Needs your attention (the lead):')
      expect(printed.trimEnd().endsWith('The laws are in CLAUDE.md; use one only as LAW-1 says.')).toBe(true)
    })

    it('should print nothing for what is not the input of the hook', () => {
      expect(sessionStart({}, main.path, git)).toBe('')
      expect(sessionStart('startup', main.path, git)).toBe('')
      expect(types()).toEqual([])
    })
  })

  describe(userPromptSubmit.name, () => {
    it('should settle the question a line of the message answers, tell the lead, and make the views', () => {
      appendEvents(main.path, [{ type: 'awaiting-owner', by: 'lead', question: 'Now?', options: ['yes', 'no'] }])
      const printed = userPromptSubmit({ prompt: 'Thanks.\nQ1 yes' }, main.path, git)
      expect(contextOf(printed)).toBe('Q1 is answered: yes (the question: Now?). It is recorded as settled.')
      expect(events().at(-1)).toMatchObject({ type: 'settled', by: 'hook', how: 'answered', answer: 'yes' })
      expect(fs.readFileSync(path.join(main.path, '.work/status.md'), 'utf8')).not.toContain('Now?')
    })

    it('should say a number nobody asked, and record nothing', () => {
      const printed = userPromptSubmit({ prompt: 'Q7 yes' }, main.path, git)
      expect(contextOf(printed)).toMatch(/Q7: no question has that number/)
      expect(types()).toEqual([])
    })

    it('should print nothing for a message with no line that begins with a question number', () => {
      expect(userPromptSubmit({ prompt: 'What about Q1?' }, main.path, git)).toBe('')
      expect(userPromptSubmit({}, main.path, git)).toBe('')
      expect(userPromptSubmit(undefined, main.path, git)).toBe('')
    })
  })

  describe('around a sub agent', () => {
    const BRIEF = 'Work: w-1-laws.reviewer\n\nReview the laws.'

    it('should record the dispatch, the joining and the report of an agent of an open piece', () => {
      appendEvents(main.path, [{ type: 'work-opened', by: 'lead', work: 'w-1-laws', title: 'Laws' }])
      const toolInput = { description: 'Review the laws', prompt: BRIEF, subagent_type: 'general-purpose' }
      expect(agentDispatched({ tool_input: toolInput }, main.path)).toBe('')
      expect(agentJoined({ tool_input: toolInput, tool_response: { agentId: 'a1' } }, main.path)).toBe('')
      const stop = { agent_id: 'a1', agent_type: 'general-purpose', last_assistant_message: 'It is fine.' }
      expect(agentReported(stop, main.path, git)).toBe('')
      expect(events().slice(1)).toMatchObject([
        { type: 'agent-dispatched', work: 'w-1-laws', role: 'reviewer', what: 'Review the laws' },
        { type: 'agent-joined', work: 'w-1-laws', agent: 'a1', role: 'reviewer' },
        { type: 'agent-reported', work: 'w-1-laws', agent: 'a1', did: 'It is fine.' },
      ])
      expect(fs.readFileSync(path.join(main.path, '.work/status.md'), 'utf8')).toContain('reviewer reported')
    })

    it('should tell the lead when the brief names a piece that is not open, and record the agent all the same', () => {
      const printed = agentDispatched({ tool_input: { description: 'Review', prompt: BRIEF } }, main.path)
      expect(contextOf(printed)).toMatch(/w-1-laws, which is no open piece of work/)
      expect(types()).toEqual(['agent-dispatched'])
    })

    it('should record nothing of a joining with no piece, or of the stop of an agent with no type', () => {
      expect(
        agentJoined({ tool_input: { prompt: 'Find it.' }, tool_response: { agentId: 'a1' } }, main.path)
      ).toBe('')
      expect(agentJoined(undefined, main.path)).toBe('')
      expect(agentReported({ agent_id: 'a1', agent_type: '' }, main.path, git)).toBe('')
      expect(types()).toEqual([])
    })

    it('should give a sub agent that has a type the laws, and one of no type nothing', () => {
      fs.mkdirSync(path.join(main.path, '.claude'))
      fs.writeFileSync(path.join(main.path, LAW_BOOK_FILE), lawBookText(LAW_BOOK))
      const context = contextOf(agentStarted({ agent_type: 'Explore' }, main.path))
      expect(context).toMatch(/^The laws of this repository /)
      expect(context).toContain('**LAW-1. ')
      expect(agentStarted({ agent_type: '' }, main.path)).toBe('')
    })
  })

  describe(agentToolCall.name, () => {
    const call = (over: Record<string, unknown>) => {
      return {
        hook_event_name: 'PostToolUse',
        tool_name: 'Bash',
        cwd: main.path,
        agent_id: 'a1',
        tool_input: { command: 'echo a secret', description: 'Run the tests' },
        ...over,
      }
    }
    const gitIn = (toplevel: string) => {
      return (args: readonly string[]) => {
        return args.includes('--show-toplevel') ? `${toplevel}\n` : ''
      }
    }

    it('should note what an agent in the main checkout did: the description, never the command, and no files', () => {
      expect(agentToolCall(call({}), main.path, gitIn(main.path))).toBe('')
      const entry = readLive(main.path, 'a1')
      expect(entry).toMatchObject({
        worktree: '',
        start: '',
        commits: 0,
        files: [],
        did: { what: 'Run the tests' },
      })
      expect(JSON.stringify(entry)).not.toContain('secret')
      expect(Object.keys(readAllLive(main.path))).toEqual(['a1'])
    })

    it('should note what it is doing before the tool runs, and keep what it did last', () => {
      agentToolCall(call({ tool_input: { file_path: 'a.ts' }, tool_name: 'Edit' }), main.path, gitIn(main.path))
      agentToolCall(call({ hook_event_name: 'PreToolUse' }), main.path, gitIn(main.path))
      expect(readLive(main.path, 'a1')).toMatchObject({
        doing: { what: 'Run the tests' },
        did: { what: 'a Edit call' },
      })
    })

    it("should pass over the lead's own calls, which have no agent", () => {
      expect(agentToolCall(call({ agent_id: undefined }), main.path, gitIn(main.path))).toBe('')
      expect(agentToolCall(call({ cwd: undefined }), main.path, gitIn(main.path))).toBe('')
      expect(agentToolCall('nothing', main.path, gitIn(main.path))).toBe('')
      expect(readAllLive(main.path)).toEqual({})
    })
  })
})
